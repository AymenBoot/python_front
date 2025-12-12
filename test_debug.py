from data_loader import DataLoader
import numpy as np
from sklearn.linear_model import LinearRegression
import pandas as pd

try:
    print("Loading data...")
    loader = DataLoader() # Assumes full_grouped.csv is in the same dir or handled by DataLoader
    
    print("Fetching time series for Global...")
    data = loader.get_time_series('Global')
    
    if not data or 'confirmed' not in data:
        print("Error: No data found.")
    else:
        print(f"Data points found: {len(data['confirmed'])}")
        
        y = np.array(data['confirmed'])
        X = np.arange(len(y)).reshape(-1, 1)
        
        # Lookback 30 days
        lookback = 30
        if len(y) > lookback:
            X_train = X[-lookback:]
            y_train = y[-lookback:]
        else:
            X_train = X
            y_train = y
            
        print(f"Training on {len(X_train)} points")
        
        model = LinearRegression()
        model.fit(X_train, y_train)
        
        future_days = 7
        last_day_index = X[-1][0]
        X_future = np.arange(last_day_index + 1, last_day_index + 1 + future_days).reshape(-1, 1)
        y_pred = model.predict(X_future)
        
        print("Prediction successful.")
        print("Next 7 days predictions:", y_pred.astype(int))

except Exception as e:
    print(f"AN ERROR OCCURRED: {e}")
