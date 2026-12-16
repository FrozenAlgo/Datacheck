
def generate_report(df):
    """Generate a data quality report for a Pandas DataFrame."""

    total_rows, total_columns = df.shape

    missing_values = df.isnull().sum().to_dict()

    duplicate_rows = int(df.duplicated().sum())

    column_types = {
        column: str(dtype)
        for column, dtype in df.dtypes.items()
    }

    return {
        "total_rows": int(total_rows),
        "total_columns": int(total_columns),
        "missing_values": {
            column: int(count)
            for column, count in missing_values.items()
        },
        "duplicate_rows": duplicate_rows,
        "column_types": column_types
    }
