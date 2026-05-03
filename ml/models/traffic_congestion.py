import pandas as pd
import numpy as np
import lightgbm as lgb
import mlflow
import mlflow.lightgbm
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error, mean_absolute_error
import os
import joblib

def generate_traffic_data(n_samples=50000):
    """Generates synthetic traffic corridor telemetry"""
    np.random.seed(42)
    
    hour_of_day = np.random.randint(0, 24, n_samples)
    day_of_week = np.random.randint(0, 7, n_samples)
    is_holiday = np.random.binomial(1, 0.05, n_samples)
    weather_condition = np.random.randint(0, 4, n_samples) # 0: clear, 1: cloudy, 2: rain, 3: storm
    rainfall_mm = np.where(weather_condition >= 2, np.random.exponential(5, n_samples), 0)
    local_event = np.random.binomial(1, 0.02, n_samples)
    school_in_session = np.where((hour_of_day >= 7) & (hour_of_day <= 15) & (day_of_week < 5) & (is_holiday == 0), 1, 0)
    
    # Base generic flow
    congestion = 20.0
    
    # Rush hour mapping (8-10 AM, 5-8 PM)
    rush_hour = ((hour_of_day >= 8) & (hour_of_day <= 10)) | ((hour_of_day >= 17) & (hour_of_day <= 20))
    congestion += rush_hour * 45
    
    # Weekend reduction
    congestion -= (day_of_week >= 5) * 25
    
    # Weather multiplier
    congestion += rainfall_mm * 1.5
    
    # Dynamic events
    congestion += local_event * 30
    congestion += school_in_session * 15
    congestion -= is_holiday * 20
    
    # Injection of random gaussian anomalies
    congestion += np.random.normal(0, 8, n_samples)
    
    target = np.clip(congestion, 0, 100)
    
    df = pd.DataFrame({
        'hour_of_day': hour_of_day,
        'day_of_week': day_of_week,
        'is_holiday': is_holiday,
        'weather_condition': weather_condition,
        'rainfall_mm': rainfall_mm,
        'local_event': local_event,
        'school_in_session': school_in_session
    })
    
    return df, target

def train_lgbm():
    print("Generating Traffic Congestion Data...")
    X, y = generate_traffic_data()
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    mlflow.set_experiment("city-twin-models")
    
    with mlflow.start_run(run_name="LightGBM_Congestion"):
        print("Training LightGBM Regressor...")
        model = lgb.LGBMRegressor(n_estimators=150, learning_rate=0.08, max_depth=7, random_state=42)
        model.fit(X_train, y_train)
        
        preds = model.predict(X_test)
        rmse = np.sqrt(mean_squared_error(y_test, preds))
        mae = mean_absolute_error(y_test, preds)
        
        print(f"Validation RMSE: {rmse:.2f} | MAE: {mae:.2f}")
        
        mlflow.log_metric("rmse", rmse)
        mlflow.log_metric("mae", mae)
        mlflow.lightgbm.log_model(model, "model")
        
        os.makedirs(os.path.dirname(__file__), exist_ok=True)
        model_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "models", "traffic_congestion.pkl")
        joblib.dump(model, model_path)
        print(f"LightGBM Regression model saved safely to {model_path}")

if __name__ == '__main__':
    train_lgbm()
