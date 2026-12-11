# NRK Products – FastAPI + React CRUD App

A full‑stack product inventory application built with FastAPI (Python) and React. The backend exposes CRUD APIs for products stored in PostgreSQL, and the frontend provides a clean UI to create, read, update, and delete products.

---

## Features
- **FastAPI backend** with CORS enabled for the React dev server
- **PostgreSQL** persistence via SQLAlchemy ORM
- **CRUD endpoints**: list, get by id, create, update, delete
- **React frontend** with filtering, sorting, inline edit/delete, and form validation
- **Seed data** inserted automatically on first run

---

## Project Structure
```
FASTAPI/
  main.py                # FastAPI app and endpoints
  database.py            # SQLAlchemy engine and session factory
  database_model.py      # SQLAlchemy models (Product)
  model.py               # Pydantic schema (Products)
  frontend/              # React app (create-react-app)
    package.json
    src/
      App.js             # UI consuming the API
      TaglineSection.js
      ...
  myenv/                 # (optional) Python virtual environment
```

---

## Prerequisites
- Python 3.13 (project uses a local venv `myenv/` in the repo)
- Node.js 18+ and npm
- PostgreSQL 13+ running locally

Ensure a PostgreSQL database exists and is reachable with the configured URL. Default connection string is in `database.py`:
```


---

## Backend Setup (FastAPI)
1. Create/activate a virtual environment (optional if you use `myenv/` already present):
```bash
# Windows PowerShell
python -m venv myenv
myenv\Scripts\Activate.ps1

# Install dependencies
pip install fastapi uvicorn sqlalchemy psycopg2-binary pydantic
```

2. Configure the database URL in `database.py` if different from default:
```python
db_url = "postgresql://<user>:<password>@<host>:<port>/<database>"
```

3. Run the backend:
```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

- API root: http://localhost:8000/
- OpenAPI docs: http://localhost:8000/docs
- Redoc docs: http://localhost:8000/redoc

On first run, tables are created and seed products are inserted if the table is empty.

---

## Frontend Setup (React)
1. Navigate to the frontend directory and install dependencies:
```bash
cd frontend
npm install
```

2. Start the React development server:
```bash
npm start
```

- React dev server: http://localhost:3000
- The frontend calls the backend at `http://localhost:8000` (see `src/App.js`). `package.json` also sets a `proxy` to `http://localhost:8000`.

If you change backend host/port, update `src/App.js` (axios `baseURL`) and `package.json` `proxy` accordingly.

---

## Configuration
- CORS: In `main.py`, CORS allows `http://localhost:3000`.
- Database URL: In `database.py` via `db_url` variable.
- Table name: SQLAlchemy model `Product` maps to table `MyProducts`.

Optional: Use environment variables instead of hardcoding the DB URL. Example pattern:
```python
import os
db_url = os.getenv("DATABASE_URL", "postgresql://postgres:password@localhost:5432/ProductsDB")
```

---

## Data Model
- `Products` (Pydantic request/response model)
  - id: integer
  - name: string
  - description: string
  - price: float
  - quantity: integer

- `Product` (SQLAlchemy ORM, table `MyProducts`)
  - id (PK, int)
  - name (str)
  - description (str)
  - price (float)
  - quantity (int)

---

## API Reference
Base URL: `http://localhost:8000`

- GET `/` → Welcome message
  - Response: `"Welcome to NRK Productions"`

- GET `/products` → List all products
  - 200: Array of products

- GET `/products/{product_id}` → Get a product by id
  - 200: Product object
  - 200 with string: `"Product not found"` (note: not a 404)

- POST `/products` → Create a new product
  - Body (JSON): `{ id, name, description, price, quantity }`
  - 200: Returns the in-memory `products` list (note: current implementation returns a static list)

- PUT `/products/{product_id}` → Update a product
  - Body (JSON): `{ id, name, description, price, quantity }`
  - 200: `"Product updated successfully"` or `"Product not found"`

- DELETE `/products/{product_id}` → Delete a product
  - 200: `"Product deleted successfully"` or `"Product not found"`

Notes:
- The backend currently returns plain strings for not-found cases and on success for update/delete. In production, consider using proper HTTP status codes and JSON error bodies.

---

## Frontend Overview
The React app (`frontend/src/App.js`):
- Fetches products from `/products/` on load and on refresh
- Provides a form to add or edit a product
- Supports delete, filter by text, and sorting by id/name/price/quantity
- Shows success and error messages with auto-dismiss

Axios `baseURL` is set to `http://localhost:8000`. If the backend URL changes, update it here.

---

## Running End-to-End (Dev)
In two terminals:
1) Backend
```bash
# from repository root
myenv\Scripts\Activate.ps1
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```
2) Frontend
```bash
cd frontend
npm install
npm start
```
Open http://localhost:3000 in your browser.

---

## Troubleshooting
- Backend cannot connect to DB
  - Verify PostgreSQL is running and credentials in `database.py` are correct
  - Ensure `ProductsDB` exists: create it via `createdb ProductsDB` or GUI client

- CORS errors in browser
  - Ensure backend is running on port 8000 and CORS allows `http://localhost:3000`

- API 500 errors
  - Check terminal logs (SQLAlchemy `echo=True` prints SQL)
  - Confirm the table `MyProducts` exists; it is auto-created by `main.py` on startup

- Frontend shows “Failed to fetch products”
  - Confirm backend is reachable at `http://localhost:8000`
  - If you changed ports, update `frontend/src/App.js` and `frontend/package.json` `proxy`

---

## Suggested Improvements (Future Work)
- Use environment variables for secrets and DB URL
- Return proper HTTP status codes and JSON error payloads
- Fix POST `/products` to return created resource or DB state, not in-memory list
- Add pagination and server-side filtering
- Add tests (backend and frontend)

---

## License
This project is for learning/demo purposes. Add a license if you plan to distribute.
