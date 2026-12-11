from sqlalchemy import Column, Integer, String, Float
from sqlalchemy.orm import declarative_base

Base = declarative_base()

class Asset(Base):
    __tablename__ = "assets"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    asset_name = Column(String(100), nullable=False, index=True)
    category = Column(String(50), nullable=False)
    assigned_to = Column(String(100), nullable=True, default="Unassigned")
    status = Column(String(30), nullable=False, default="Available")
    purchase_cost = Column(Float, nullable=False)