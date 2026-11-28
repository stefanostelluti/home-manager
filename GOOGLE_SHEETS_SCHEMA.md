# Google Sheets Database Schema (`Domus` Personal Home Manager)

Domus uses a single user-owned Google Spreadsheet as its zero-budget relational-style database via the **Google Sheets API v4**.

You do **not** have to create these tabs manually — once signed in with your whitelisted Google account, open **Sheets & Settings → Initialize Tabs** to auto-create every missing tab and write row-1 column headers without overwriting existing rows.

---

## Worksheet Tabs & Columns

### 1. `Config`
Stores key-value property & baseline configuration.

| Column | Header | Type / Notes |
| --- | --- | --- |
| A | `key` | `property_name`, `floorplan_image_url`, `currency`, `energy_rate_kwh_eur`, `baseline_kwh_per_m2_year`, `co_owner_a_name`, `co_owner_b_name` |
| B | `value` | Stringified value |
| C | `updated_at` | ISO-8601 timestamp |
| D | `updated_by` | Co-owner email |

### 2. `Zones`
Interactive pins and room/component polygons overlaid on the floor plan render.

| Column | Header | Type / Notes |
| --- | --- | --- |
| A | `id` | Primary key (e.g., `zone_living`) |
| B | `name` | Room or structural component name |
| C | `category` | `Room` \| `Structural` \| `Utility` \| `Outdoor` |
| D | `area_m2` | Numeric square meters |
| E | `shape_type` | `pin` \| `polygon` |
| F | `coordinates_json` | JSON array of percentage coordinates `[{"x":12.5,"y":20.0}, ...]` (0–100) |
| G | `color` | Hex accent color (e.g., `#C2410C`) |
| H | `energy_factor` | Multiplier applied to household baseline `kWh/m²/yr` (`0` for structural components) |
| I | `description` | Short room/component summary |
| J | `updated_at` | ISO-8601 timestamp |

### 3. `Furniture`
Planned and purchased furniture/fixtures linked by `zone_id`, including installment plans (*rate*).

| Column | Header | Type / Notes |
| --- | --- | --- |
| A | `id` | Primary key |
| B | `zone_id` | Foreign key → `Zones.id` |
| C | `name` | Item name |
| D | `category` | Seating, Dining, Lighting, Appliances, etc. |
| E | `status` | `Planned` \| `Ordered` \| `Delivered/Installed` |
| F | `estimated_cost` | Numeric |
| G | `actual_cost` | Numeric |
| H | `funding_source` | Co-owner A, Co-owner B, Joint Savings, Family / Gift, etc. |
| I | `is_installment` | `true` \| `false` |
| J | `installment_total` | Numeric |
| K | `installment_count` | Integer |
| L | `installment_monthly` | Numeric |
| M | `installment_paid_count` | Integer |
| N | `installment_start_date` | `YYYY-MM-DD` |
| O | `installment_end_date` | `YYYY-MM-DD` |
| P | `vendor` | Store / brand |
| Q | `product_url` | URL |
| R | `notes` | Free text |
| S | `updated_at` | ISO-8601 timestamp |

### 4. `Renovations`
Historical and planned renovations & maintenance interventions linked by `zone_id`.

| Column | Header | Type / Notes |
| --- | --- | --- |
| A | `id` | Primary key |
| B | `zone_id` | Foreign key → `Zones.id` |
| C | `title` | Intervention title (e.g., Floor Replacement) |
| D | `status` | `Planned` \| `In Progress` \| `Completed` |
| E | `target_date` | `YYYY-MM-DD` |
| F | `completed_date` | `YYYY-MM-DD` |
| G | `estimated_cost` | Numeric |
| H | `actual_cost` | Numeric |
| I | `contractor` | Contractor or firm name |
| J | `contractor_contact` | Phone or email |
| K | `funding_source` | Fund source attribution |
| L | `notes` | Scope, tax deduction, warranty notes |
| M | `updated_at` | ISO-8601 timestamp |

### 5. `Comments`
Narrative Markdown notes & decision threads per room/component.

| Column | Header | Type / Notes |
| --- | --- | --- |
| A | `id` | Primary key |
| B | `zone_id` | Foreign key → `Zones.id` |
| C | `author_name` | Display name |
| D | `author_email` | Whitelisted Google email |
| E | `created_at` | ISO-8601 timestamp |
| F | `content_markdown` | Markdown text |
| G | `tags` | Comma-separated tags (e.g., `Design, Lighting`) |

### 6. `Financials`
Property acquisition costs (purchase price, notary, agency, taxes, deposits) and general property-wide expenses.

| Column | Header | Type / Notes |
| --- | --- | --- |
| A | `id` | Primary key |
| B | `type` | `Acquisition` \| `General Expense` |
| C | `category` | Purchase Price, Notary Fees, Agency Fees, Taxes, Insurance, etc. |
| D | `title` | Description |
| E | `amount` | Numeric |
| F | `date` | `YYYY-MM-DD` |
| G | `funding_source` | Fund source attribution |
| H | `is_installment` | `true` \| `false` |
| I | `installment_count` | Integer |
| J | `installment_monthly` | Numeric |
| K | `installment_paid_count` | Integer |
| L | `installment_start_date` | `YYYY-MM-DD` |
| M | `installment_end_date` | `YYYY-MM-DD` |
| N | `status` | `Paid` \| `Pending` \| `Scheduled` |
| O | `notes` | Free text |
| P | `updated_at` | ISO-8601 timestamp |

### 7. `Mortgage`
Mortgage terms used to compute monthly payments and amortization schedule.

| Column | Header | Type / Notes |
| --- | --- | --- |
| A | `id` | Primary key |
| B | `lender` | Bank / lender name |
| C | `principal` | Loan principal amount |
| D | `annual_interest_rate` | TAN % (e.g., `2.85`) |
| E | `duration_years` | Integer years |
| F | `start_date` | `YYYY-MM-DD` |
| G | `monthly_payment` | Optional custom override (`0` = auto-calculate) |
| H | `rate_type` | `Fixed` \| `Variable` \| `Mixed` |
| I | `notes` | Free text |
| J | `updated_at` | ISO-8601 timestamp |

### 8. `Documents`
Categorized index of Google Drive links for deeds, blueprints, contracts, and warranties.

| Column | Header | Type / Notes |
| --- | --- | --- |
| A | `id` | Primary key |
| B | `category` | `Notarized Deeds (Rogito)` \| `Mortgage & Amortization` \| `Cadastral Records (Visure & Blueprints)` \| `Invoices, Receipts & Warranties` \| `Other` |
| C | `title` | Document title |
| D | `drive_url` | Google Drive share URL |
| E | `zone_id` | Optional foreign key → `Zones.id` |
| F | `document_date` | `YYYY-MM-DD` |
| G | `notes` | Notes |
| H | `uploaded_by` | Co-owner name |
| I | `updated_at` | ISO-8601 timestamp |

---

## Synchronization Contract (Strict Manual Sync)

- **Initial Load:** Single `values:batchGet` request across all 8 tabs once authenticated.
- **Manual Refresh:** User clicks **Sync / Refresh** in the top header (`values:batchGet`).
- **Explicit Save:** Clicking **Save** or **Post** on any form triggers either:
  - `PUT /values/'Tab'!A{row}` (if row ID already exists in column A), or
  - `POST /values/'Tab'!A:Z:append` (for new items), or
  - `POST :batchUpdate` with `deleteDimension` (for explicit deletes).
- **Zero Background Polling / Zero Auto-Save on Keystroke.**
