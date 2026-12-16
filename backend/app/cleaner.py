
import pandas as pd


def clean_dataframe(
    df,
    remove_duplicates=False,
    missing_strategy="none",
    constant_value="Unknown",
    trim_whitespace=False,
    drop_columns=None,
):
    """
    Apply selected cleaning operations and return:
    - cleaned DataFrame
    - detailed cleaning summary and log
    """

    cleaned_df = df.copy()
    drop_columns = drop_columns or []

    rows_before = len(cleaned_df)
    columns_before = len(cleaned_df.columns)
    missing_before = int(cleaned_df.isna().sum().sum())
    duplicates_before = int(cleaned_df.duplicated().sum())

    log = []

    # Validate selected columns before changing the DataFrame.
    invalid_columns = [
        column for column in drop_columns
        if column not in cleaned_df.columns
    ]

    if invalid_columns:
        raise ValueError(
            f"Columns not found: {invalid_columns}"
        )

    valid_strategies = {
        "none",
        "drop_rows",
        "fill_mean",
        "fill_median",
        "fill_mode",
        "fill_constant",
    }

    if missing_strategy not in valid_strategies:
        raise ValueError("Invalid missing value strategy.")

    # 1. Trim whitespace in text columns.
    if trim_whitespace:
        text_columns = cleaned_df.select_dtypes(
            include=["object", "string"]
        ).columns

        changed_cells = 0

        for column in text_columns:
            original = cleaned_df[column]
            trimmed = original.str.strip()

            changed_cells += int(
                (original.notna() & original.ne(trimmed)).sum()
            )

            cleaned_df[column] = trimmed

        log.append({
            "operation": "trim_whitespace",
            "columns_affected": len(text_columns),
            "cells_changed": changed_cells,
        })

    # 2. Remove duplicate rows.
    if remove_duplicates:
        before = len(cleaned_df)
        cleaned_df = cleaned_df.drop_duplicates()
        removed = before - len(cleaned_df)

        log.append({
            "operation": "remove_duplicates",
            "rows_removed": int(removed),
        })

    # 3. Handle missing values.
    if missing_strategy == "drop_rows":
        before = len(cleaned_df)
        cleaned_df = cleaned_df.dropna()
        removed = before - len(cleaned_df)

        log.append({
            "operation": "drop_missing_rows",
            "rows_removed": int(removed),
        })

    elif missing_strategy in ("fill_mean", "fill_median"):
        numeric_columns = cleaned_df.select_dtypes(
            include="number"
        ).columns

        filled_by_column = {}

        for column in numeric_columns:
            missing_count = int(cleaned_df[column].isna().sum())

            if missing_count == 0:
                continue

            if missing_strategy == "fill_mean":
                fill_value = cleaned_df[column].mean()
            else:
                fill_value = cleaned_df[column].median()

            if pd.notna(fill_value):
                cleaned_df[column] = cleaned_df[column].fillna(
                    fill_value
                )
                filled_by_column[str(column)] = missing_count

        log.append({
            "operation": missing_strategy,
            "filled_by_column": filled_by_column,
            "total_filled": int(sum(filled_by_column.values())),
        })

    elif missing_strategy == "fill_mode":
        filled_by_column = {}

        for column in cleaned_df.columns:
            missing_count = int(cleaned_df[column].isna().sum())

            if missing_count == 0:
                continue

            modes = cleaned_df[column].mode(dropna=True)

            if not modes.empty:
                cleaned_df[column] = cleaned_df[column].fillna(
                    modes.iloc[0]
                )
                filled_by_column[str(column)] = missing_count

        log.append({
            "operation": "fill_mode",
            "filled_by_column": filled_by_column,
            "total_filled": int(sum(filled_by_column.values())),
        })

    elif missing_strategy == "fill_constant":
        filled_by_column = {}

        for column in cleaned_df.columns:
            missing_count = int(cleaned_df[column].isna().sum())

            if missing_count == 0:
                continue

            cleaned_df[column] = cleaned_df[column].fillna(
                constant_value
            )
            filled_by_column[str(column)] = missing_count

        log.append({
            "operation": "fill_constant",
            "constant_value": constant_value,
            "filled_by_column": filled_by_column,
            "total_filled": int(sum(filled_by_column.values())),
        })

    # 4. Drop only columns explicitly selected by the user.
    if drop_columns:
        cleaned_df = cleaned_df.drop(columns=drop_columns)

        log.append({
            "operation": "drop_columns",
            "columns_removed": [str(c) for c in drop_columns],
            "total_removed": len(drop_columns),
        })

    # Final measurements.
    missing_after = int(cleaned_df.isna().sum().sum())

    summary = {
        "rows_before": int(rows_before),
        "rows_after": int(len(cleaned_df)),
        "columns_before": int(columns_before),
        "columns_after": int(len(cleaned_df.columns)),
        "duplicates_before": int(duplicates_before),
        "duplicates_after": int(cleaned_df.duplicated().sum()),
        "missing_before": int(missing_before),
        "missing_after": int(missing_after),
        "missing_values_resolved": int(
            missing_before - missing_after
        ),
        "cleaning_log": log,
    }

    return cleaned_df, summary
