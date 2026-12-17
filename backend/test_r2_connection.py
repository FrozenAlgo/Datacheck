
from app.storage import (
    get_r2_client,
    get_r2_bucket_name,
    upload_file,
    delete_file,
)

test_key = "datacheck-tests/connection-test.txt"
test_contents = b"DataCheck R2 upload test successful."

try:
    upload_file(
        test_contents,
        test_key,
        "text/plain",
    )

    client = get_r2_client()

    response = client.get_object(
        Bucket=get_r2_bucket_name(),
        Key=test_key,
    )

    downloaded_contents = response["Body"].read()

    if downloaded_contents != test_contents:
        raise RuntimeError("Uploaded content does not match.")

    print("SUCCESS: Upload and download verified!")

    delete_file(test_key)

    print("SUCCESS: Test object deleted!")

except Exception as error:
    print("R2 test failed:", str(error))

    try:
        delete_file(test_key)
    except Exception:
        pass
