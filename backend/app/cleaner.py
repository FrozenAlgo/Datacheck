
import pandas as pd


def clean_dataframe(
    df,
    remove_duplicates=False,
    missing_strategy="none"
):
    cleaned_df = df.copy()

    original_rows = len(cleaned_df)
    original_duplicates = int(cleaned_df.duplicated().sum())

    original_missing = int(cleaned_df.isnull().sum().sum())

    if remove_duplicates:
        cleaned_df = cleaned_df.drop_duplicates()

    if missing_strategy == "drop_rows":
        cleaned_df = cleaned_df.dropna()

    elif missing_strategy == "fill_mean":
        numeric_columns = cleaned_df.select_dtypes(
            include="number"
        ).columns

        for column in numeric_columns:
            cleaned_df[column] = cleaned_df[column].fillna(
                cleaned_df[column].mean()
            )

    elif missing_strategy == "fill_median":
        numeric_columns = cleaned_df.select_dtypes(
            include="number"
        ).columns

        for column in numeric_columns:
            cleaned_df[column] = cleaned_df[column].fillna(
                cleaned_df[column].median()
            )

    elif missing_strategy == "fill_mode":
        for column in cleaned_df.columns:
            modes = cleaned_df[column].mode()

            if not modes.empty:
                cleaned_df[column] = cleaned_df[column].fillna(
                    modes.iloc[0]
                )

    elif missing_strategy != "none":
        raise ValueError("Invalid missing value strategy.")

    return cleaned_df, {
        "original_rows": original_rows,
        "cleaned_rows": len(cleaned_df),
        "removed_duplicates": (
            original_duplicates if remove_duplicates else 0
        ),
        "missing_values_before": original_missing,
        "missing_values_after": int(
            cleaned_df.isnull().sum().sum()
        )
    }
