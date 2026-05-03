import os
import joblib
import numpy as np
import pandas as pd
import xgboost as xgb
import mlflow
import mlflow.xgboost
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, classification_report

def generate_synthetic_data(n_samples=10000):
    """Generates synthetic dataset simulating realistic feature distributions across India's topological tiers"""
    np.random.seed(42)
    
    # Generate realistic hydrological ranges
    rainfall_24h = np.random.exponential(scale=20, size=n_samples) # mm
    rainfall_7d = rainfall_24h + np.random.exponential(scale=50, size=n_samples)
    reservoir_level_pct = np.random.uniform(30, 100, size=n_samples)
    drainage_capacity_index = np.random.uniform(0.1, 1.0, size=n_samples)
    soil_permeability = np.random.uniform(0.1, 1.0, size=n_samples)
    slope_degrees = np.random.uniform(0, 30, size=n_samples)
    elevation_m = np.random.uniform(0, 500, size=n_samples)
    population_density = np.random.uniform(1000, 50000, size=n_samples)
    historical_flood_count = np.random.poisson(lam=1, size=n_samples)
    
    month = np.random.randint(1, 13, size=n_samples)
    month_sin = np.sin(2 * np.pi * month / 12.0)
    month_cos = np.cos(2 * np.pi * month / 12.0)
    
    # Calculate an objective risk heuristic score representing physical risk
    risk_score = (
        (rainfall_24h * 0.3) + 
        (rainfall_7d * 0.1) + 
        (reservoir_level_pct * 0.2) - 
        (drainage_capacity_index * 50) - 
        (elevation_m * 0.05) + 
        (historical_flood_count * 10)
    )
    
    # Add random noise
    risk_score += np.random.normal(0, 10, size=n_samples)
    
    # Bin into 3 target classes: 0 (Low), 1 (Moderate), 2 (High)
    percentiles = np.percentile(risk_score, [60, 85])
    
    target = np.zeros(n_samples, dtype=int)
    target[risk_score > percentiles[0]] = 1
    target[risk_score > percentiles[1]] = 2
    
    df = pd.DataFrame({
        'rainfall_24h': rainfall_24h,
        'rainfall_7d': rainfall_7d,
        'reservoir_level_pct': reservoir_level_pct,
        'drainage_capacity_index': drainage_capacity_index,
        'soil_permeability': soil_permeability,
        'slope_degrees': slope_degrees,
        'elevation_m': elevation_m,
        'population_density': population_density,
        'historical_flood_count': historical_flood_count,
        'month_sin': month_sin,
        'month_cos': month_cos
    })
    
    return df, target

def train_and_save():
    """Trains the XGBoost Classifier, tracks via MLflow, and exports the serialized model"""
    print("Generating synthetic data (10k records)...")
    X, y = generate_synthetic_data(10000)
    
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    mlflow.set_experiment("flood_risk_prediction")
    
    with mlflow.start_run():
        print("Training XGBoost Multi-Class Classifier...")
        clf = xgb.XGBClassifier(
            objective='multi:softprob',
            num_class=3,
            n_estimators=100,
            learning_rate=0.1,
            max_depth=5,
            random_state=42,
            eval_metric="mlogloss"
        )
        
        clf.fit(X_train, y_train)
        
        preds = clf.predict(X_test)
        acc = accuracy_score(y_test, preds)
        
        print(f"Validation Accuracy: {acc:.4f}")
        print(classification_report(y_test, preds))
        
        # Log to MLflow locally
        mlflow.log_metric("accuracy", acc)
        mlflow.xgboost.log_model(clf, "model")
        
        # Save explicit local .pkl binary for direct API inference usage without MLflow active dependency
        os.makedirs(os.path.dirname(__file__), exist_ok=True)
        model_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "models", "flood_risk.pkl")
        joblib.dump(clf, model_path)
        print(f"Model safely serialized to {model_path}")

if __name__ == "__main__":
    train_and_save()
