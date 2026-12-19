#!/usr/bin/env python3
import csv
import io
import json
import os
import sys
from typing import List

import requests
from google.oauth2.service_account import Credentials
from googleapiclient.discovery import build


SCOPES = ["https://www.googleapis.com/auth/spreadsheets"]


def require_env(name: str) -> str:
    value = os.getenv(name, "").strip()
    if not value:
        raise RuntimeError(f"Missing required environment variable: {name}")
    return value


def download_csv(export_url: str, export_token: str) -> List[List[str]]:
    response = requests.get(
        export_url,
        headers={"Authorization": f"Bearer {export_token}"},
        timeout=30,
    )
    if response.status_code != 200:
        raise RuntimeError(f"CSV export request failed ({response.status_code}): {response.text[:400]}")

    text = response.content.decode("utf-8-sig")
    reader = csv.reader(io.StringIO(text))
    rows = [row for row in reader]
    if not rows:
        raise RuntimeError("CSV export returned no rows.")
    return rows


def get_sheets_service(service_account_json: str):
    info = json.loads(service_account_json)
    creds = Credentials.from_service_account_info(info, scopes=SCOPES)
    return build("sheets", "v4", credentials=creds, cache_discovery=False)


def ensure_sheet_exists(service, spreadsheet_id: str, sheet_name: str) -> None:
    spreadsheet = service.spreadsheets().get(spreadsheetId=spreadsheet_id).execute()
    existing = {sheet["properties"]["title"] for sheet in spreadsheet.get("sheets", [])}
    if sheet_name in existing:
        return

    service.spreadsheets().batchUpdate(
        spreadsheetId=spreadsheet_id,
        body={
            "requests": [
                {
                    "addSheet": {
                        "properties": {
                            "title": sheet_name
                        }
                    }
                }
            ]
        },
    ).execute()


def write_rows(service, spreadsheet_id: str, sheet_name: str, rows: List[List[str]]) -> None:
    service.spreadsheets().values().clear(
        spreadsheetId=spreadsheet_id,
        range=sheet_name,
        body={},
    ).execute()

    service.spreadsheets().values().update(
        spreadsheetId=spreadsheet_id,
        range=f"{sheet_name}!A1",
        valueInputOption="RAW",
        body={"values": rows},
    ).execute()


def main() -> int:
    try:
        export_url = require_env("RSVP_EXPORT_URL")
        export_token = require_env("RSVP_EXPORT_TOKEN")
        spreadsheet_id = require_env("GOOGLE_SHEETS_SPREADSHEET_ID")
        service_account_json = require_env("GOOGLE_SHEETS_SERVICE_ACCOUNT_JSON")
        sheet_name = os.getenv("GOOGLE_SHEETS_TAB_NAME", "RSVP").strip() or "RSVP"

        rows = download_csv(export_url, export_token)
        service = get_sheets_service(service_account_json)
        ensure_sheet_exists(service, spreadsheet_id, sheet_name)
        write_rows(service, spreadsheet_id, sheet_name, rows)

        print(f"Sync complete: {len(rows) - 1} RSVP row(s) written to tab '{sheet_name}'.")
        return 0
    except Exception as exc:
        print(f"Sync failed: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
