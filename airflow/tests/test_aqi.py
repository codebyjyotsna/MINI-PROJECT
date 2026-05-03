import pytest
import sys
import os

# Append dags directory to path to import DAG utilities
sys.path.append(os.path.join(os.path.dirname(__file__), '../dags'))
from cpcb_aqi import calculate_pm25_aqi, linear_aqi

def test_linear_aqi():
    # Example calculation check
    assert linear_aqi(50, 0, 30, 0, 15) == 25
    assert linear_aqi(100, 51, 60, 31, 45) == 75

def test_calculate_pm25_aqi():
    # Good
    assert calculate_pm25_aqi(25) == 42
    # Satisfactory
    assert calculate_pm25_aqi(45) == 75
    # Moderately Polluted
    assert calculate_pm25_aqi(75) == 149
    # Poor
    assert calculate_pm25_aqi(110) == 267
    # Very Poor
    assert calculate_pm25_aqi(200) == 362
    # Severe
    assert calculate_pm25_aqi(300) == 420
    
    # Edge Cases
    assert calculate_pm25_aqi(-10) is None
    assert calculate_pm25_aqi(None) is None
