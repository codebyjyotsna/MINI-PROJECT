import numpy as np
import pandas as pd

def generate_cyclical_features(df, date_col='date'):
    """Generate month_sin and month_cos cyclical encoding for seasonality"""
    if date_col in df.columns:
        df['month'] = pd.to_datetime(df[date_col]).dt.month
    else:
        df['month'] = 6 # Default to monsoon peak if no date
        
    df['month_sin'] = np.sin(2 * np.pi * df['month'] / 12.0)
    df['month_cos'] = np.cos(2 * np.pi * df['month'] / 12.0)
    return df

def build_flood_features(ward_data: pd.DataFrame) -> pd.DataFrame:
    """
    Constructs and structures flood risk features specifically for inference.
    Features mapped to match the XGBoost input schema perfectly.
    """
    df = ward_data.copy()
    df = generate_cyclical_features(df)
    
    # Feature whitelist precisely aligning with ML training pipeline
    features = [
        'rainfall_24h', 
        'rainfall_7d', 
        'reservoir_level_pct', 
        'drainage_capacity_index', 
        'soil_permeability', 
        'slope_degrees', 
        'elevation_m', 
        'population_density', 
        'historical_flood_count', 
        'month_sin', 
        'month_cos'
    ]
    
    # Fill any missing values conservatively
    for col in features:
        if col not in df.columns:
            df[col] = 0.0
            
    return df[features]
