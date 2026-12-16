
import pandas as pd
import numpy as np


def safe_number(value):
    """Convert numeric values into JSON-safe Python numbers."""
    if pd.isna(value):
        return None
    return float(value)


def safe_value(value):
    """Convert pandas and numpy values into JSON-safe values."""
    if pd.isna(value):
        return None

    if isinstance(value, np.generic):
        return value.item()

    if hasattr(value, "isoformat"):
        return value.isoformat()

    return value


def generate_report(df):
    """Generate a comprehensive exploratory data analysis report."""

    total_rows, total_columns = df.shape

    # Overall dataset quality
    missing_by_column = df.isnull().sum()
    missing_percent = (
        missing_by_column / total_rows * 100
        if total_rows > 0
        else missing_by_column
    )

    duplicate_rows = int(df.duplicated().sum())

    column_types = {
        column: str(dtype)
        for column, dtype in df.dtypes.items()
    }

    columns = []

    for column in df.columns:
        series = df[column]

        columns.append({
            "name": str(column),
            "data_type": str(series.dtype),
            "missing_count": int(series.isnull().sum()),
            "missing_percent": safe_number(
                missing_percent[column]
            ),
            "unique_values": int(series.nunique(dropna=True)),
            "is_constant": bool(series.nunique(dropna=True) <= 1)
        })

    # Numerical analysis
    numeric_df = df.select_dtypes(include="number")

    numeric_summary = {}

    for column in numeric_df.columns:
        series = numeric_df[column].dropna()

        if series.empty:
            numeric_summary[str(column)] = {
                "count": 0,
                "mean": None,
                "median": None,
                "std": None,
                "min": None,
                "q1": None,
                "q3": None,
                "max": None,
                "outlier_count": 0,
                "outlier_percent": 0,
                "histogram": []
            }
            continue

        q1 = series.quantile(0.25)
        q3 = series.quantile(0.75)
        iqr = q3 - q1

        lower_bound = q1 - (1.5 * iqr)
        upper_bound = q3 + (1.5 * iqr)

        outliers = series[
            (series < lower_bound) |
            (series > upper_bound)
        ]

        counts, edges = np.histogram(series, bins=10)

        histogram = [
            {
                "bin_start": safe_number(edges[i]),
                "bin_end": safe_number(edges[i + 1]),
                "count": int(counts[i])
            }
            for i in range(len(counts))
        ]

        numeric_summary[str(column)] = {
            "count": int(series.count()),
            "mean": safe_number(series.mean()),
            "median": safe_number(series.median()),
            "std": safe_number(series.std()),
            "min": safe_number(series.min()),
            "q1": safe_number(q1),
            "q3": safe_number(q3),
            "max": safe_number(series.max()),
            "outlier_count": int(len(outliers)),
            "outlier_percent": safe_number(
                len(outliers) / len(series) * 100
            ),
            "histogram": histogram
        }

    # Categorical analysis
    categorical_df = df.select_dtypes(
        include=["object", "category", "bool", "string"]
    )

    categorical_summary = {}

    for column in categorical_df.columns:
        series = categorical_df[column].dropna()
        frequencies = series.value_counts().head(10)

        categorical_summary[str(column)] = {
            "count": int(series.count()),
            "unique_values": int(series.nunique()),
            "most_frequent": (
                safe_value(frequencies.index[0])
                if not frequencies.empty else None
            ),
            "top_values": [
                {
                    "value": str(value),
                    "count": int(count)
                }
                for value, count in frequencies.items()
            ]
        }

    # Correlation analysis
    correlation_matrix = {}

    if len(numeric_df.columns) >= 2:
        correlations = numeric_df.corr()

        correlation_matrix = {
            str(column): {
                str(other_column): safe_number(value)
                for other_column, value in correlations[column].items()
            }
            for column in correlations.columns
        }

    # Small dataset preview
    preview_df = df.head(10).astype(object)
    preview_df = preview_df.where(pd.notna(preview_df), None)

    preview = [
        {
            str(column): safe_value(value)
            for column, value in row.items()
        }
        for row in preview_df.to_dict(orient="records")
    ]

    return {
        "total_rows": int(total_rows),
        "total_columns": int(total_columns),
        "missing_values": {
            str(column): int(count)
            for column, count in missing_by_column.items()
        },
        "total_missing_values": int(missing_by_column.sum()),
        "missing_percentage": safe_number(
            missing_by_column.sum() /
            (total_rows * total_columns) * 100
            if total_rows * total_columns > 0 else 0
        ),
        "duplicate_rows": duplicate_rows,
        "column_types": column_types,
        "columns": columns,
        "numeric_summary": numeric_summary,
        "categorical_summary": categorical_summary,
        "correlation_matrix": correlation_matrix,
        "preview": preview
    }
