# Software Requirements Specification (SRS): Personal Home Management Application

## 1. System Overview
A cross-platform (Desktop & Mobile responsive) personal web application designed for two co-owners to manage property expenses, documentation, renovations, and visual floor plans. The system operates at a **zero-budget/minimal-cost architecture**, utilizing Google ecosystem tools for authentication and data persistence, and is structured for easy data extraction to feed into AI analysis tools.

---

## 2. Architecture & Data Layer
* **Authentication & Access Control:**
  * Login via Google OAuth (Google Account).
  * Strict whitelist mechanism allowing access only to specific pre-configured email addresses (the two co-owners).
* **Database (Zero-Budget Storage):**
  * **Google Sheets** acts as the primary relational-style database via Google Sheets API.
  * Each core entity/module corresponds to a dedicated tab (worksheet) within a master Google Spreadsheet.
* **Synchronization Model (Explicit & Manual):**
  * **On Load:** Automatic initial fetch (`GET`) of current data from Google Sheets when the app opens.
  * **Manual Refresh:** A dedicated "Refresh/Sync" button to pull the latest changes on demand.
  * **Explicit Save/Submit:** No continuous background syncing. Changes (edits, new rows) are held locally in state/form and pushed (`POST`/`PUT`) to Google Sheets via API only when the user explicitly clicks "Save" or "Submit".
* **AI-Ready Data Export:**
  * Every module and data table must include a quick-export button (e.g., "Export JSON" / "Export CSV" or "Copy for AI") to immediately extract clean, structured data ready to be pasted into an LLM for financial or planning analysis.

---

## 3. Core Functional Modules

### 3.1. Visual Management & Interactive Floor Plan Module (Primary Hub)
* **Floor Plan Rendering:**
  * Ability to upload/render high-level top-down 3D/2D renders (e.g., images generated via Gemini) representing the target state of the home.
* **Interactive Zones/Components:**
  * Ability to define clickable hotspots, polygons, or selectable areas over specific rooms (e.g., Living Room, Kitchen, Master Bedroom) and structural components (e.g., Flooring).
* **Room/Component Details Drawer:** Clicking a room or component opens a unified view displaying:
  * **Furniture & Fixtures:** List of planned and purchased items, estimated cost vs. actual cost, purchase status (`Planned`, `Ordered`, `Delivered/Installed`), funding source (who paid / which account), and installment plans (rate) if applicable.
  * **Renovation & Maintenance Log:** Historical and planned interventions (e.g., floor replacement), including dates (completed date or target date), costs, and contractor details.
  * **Energy Consumption Estimates:** Baseline energy consumption estimates calculated dynamically based on the room's square footage ($m^2$) until real smart-meter data becomes available.
  * **Narrative Notes & Comments:** A dedicated rich-text/markdown comment thread per room/component to document planning thoughts, design ideas, decisions, and narrative context alongside hard numbers.

### 3.2. Financial & Acquisition Module
* **Property Acquisition Tracking:**
  * Purchase price, notary fees, agency fees, taxes, and initial down payments/deposits.
* **Mortgage & Financing:**
  * Mortgage principal, interest rate, duration, monthly payment, and amortization schedule tracking.
* **Expense Ledger & Fund Sources:**
  * Master view of all furniture, renovation, and house expenses aggregated from the visual module or entered directly.
  * **Fund Source Attribution:** Track where the money came from (e.g., User A personal account, User B personal account, Joint savings, Gift/Family).
  * **Installments (Rate) Tracker:** Track items bought on installment plans (total amount, number of installments, monthly amount, start/end dates, remaining balance).

### 3.3. Document Repository
* **Categorized Links/Storage:**
  * Centralized index linking to critical property documents stored in Google Drive (to maintain zero hosting costs), categorized by:
    * Notarized Deeds (*Rogito*)
    * Mortgage Contracts & Amortization Schedules
    * Cadastral Records (*Visure Catastali* & official blueprints)
    * Invoices, Receipts, and Warranties for furniture/renovations.

---

## 4. Non-Functional Requirements
* **Cross-Platform UI:** Responsive design optimized for both desktop browsers (detailed planning & floor plan mapping) and mobile devices (on-the-go expense logging and quick lookups in furniture stores).
* **Deferred Features (Out of Scope for v1):**
  * Automated push/email notifications for installment due dates or maintenance deadlines (to be implemented in v2).
  * Real-time IoT/smart-meter energy tracking.