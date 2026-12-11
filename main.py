from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List

from model import AssetCreate, AssetUpdate, AssetResponse
from database import session, engine
import database_model

app = FastAPI(
    title="IT Asset & Equipment Tracker API",
    description="RESTful API for managing organizational hardware inventory and employee allocations.",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Creates the "assets" table in PostgreSQL if it does not already exist
database_model.Base.metadata.create_all(bind=engine)


# Dependency Injection: yields a scoped DB session per request and closes it afterward
def get_db():
    db = session()
    try:
        yield db
    finally:
        db.close()


# Seed PostgreSQL with initial IT assets if the table is empty
def init_db():
    db = session()
    try:
        if db.query(database_model.Asset).count() == 0:
            seed_assets = [
                database_model.Asset(
                    asset_name="MacBook Pro 16 M3",
                    category="Laptop",
                    assigned_to="Aarav Patel",
                    status="Assigned",
                    purchase_cost=245000.00
                ),
                database_model.Asset(
                    asset_name="Dell UltraSharp 27 4K",
                    category="Monitor",
                    assigned_to="Priya Sharma",
                    status="Assigned",
                    purchase_cost=48500.00
                ),
                database_model.Asset(
                    asset_name="ThinkPad X1 Carbon Gen 11",
                    category="Laptop",
                    assigned_to="Unassigned",
                    status="Available",
                    purchase_cost=162000.00
                ),
                database_model.Asset(
                    asset_name="Cisco Meraki MX68 Firewall",
                    category="Networking",
                    assigned_to="IT Infra Team",
                    status="Maintenance",
                    purchase_cost=89000.00
                ),
                database_model.Asset(
                    asset_name="Keychron K2 Mechanical Keyboard",
                    category="Peripheral",
                    assigned_to="Rohan Desai",
                    status="Assigned",
                    purchase_cost=8500.00
                ),
            ]
            db.add_all(seed_assets)
            db.commit()
    finally:
        db.close()


init_db()


# Health check / Root endpoint
@app.get("/")
def health_check():
    return {"status": "online", "service": "IT Asset & Equipment Tracker API"}


# 1. Get all assets (ordered consistently by ID)
@app.get("/assets", response_model=List[AssetResponse])
def get_all_assets(db: Session = Depends(get_db)):
    return db.query(database_model.Asset).order_by(database_model.Asset.id.asc()).all()


# 2. Get asset by ID
@app.get("/assets/{asset_id}", response_model=AssetResponse)
def get_asset_by_id(asset_id: int, db: Session = Depends(get_db)):
    db_asset = db.query(database_model.Asset).filter(database_model.Asset.id == asset_id).first()
    if not db_asset:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Asset with ID {asset_id} not found"
        )
    return db_asset


# 3. Add a new asset
@app.post("/assets", response_model=AssetResponse, status_code=status.HTTP_201_CREATED)
def create_asset(asset: AssetCreate, db: Session = Depends(get_db)):
    db_asset = database_model.Asset(**asset.model_dump())
    db.add(db_asset)
    db.commit()
    db.refresh(db_asset)  # Populates the auto-generated PostgreSQL ID onto db_asset
    return db_asset


# 4. Update an existing asset (supports full and partial inline edits)
@app.put("/assets/{asset_id}", response_model=AssetResponse)
def update_asset(asset_id: int, updated_asset: AssetUpdate, db: Session = Depends(get_db)):
    db_asset = db.query(database_model.Asset).filter(database_model.Asset.id == asset_id).first()
    if not db_asset:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Asset with ID {asset_id} not found"
        )

    update_data = updated_asset.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_asset, field, value)

    db.commit()
    db.refresh(db_asset)
    return db_asset


# 5. Delete an asset
@app.delete("/assets/{asset_id}", status_code=status.HTTP_200_OK)
def delete_asset(asset_id: int, db: Session = Depends(get_db)):
    db_asset = db.query(database_model.Asset).filter(database_model.Asset.id == asset_id).first()
    if not db_asset:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Asset with ID {asset_id} not found"
        )

    db.delete(db_asset)
    db.commit()
    return {"message": f"Asset '{db_asset.asset_name}' deleted successfully", "id": asset_id}