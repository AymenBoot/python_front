from flask import Flask, render_template, jsonify, request
from data_loader import DataLoader
import pandas as pd
from sklearn.linear_model import LinearRegression
import numpy as np

app = Flask(__name__)
data_loader = DataLoader()

# --- Routes Frontend ---

@app.route('/')
def index():
    return render_template('index.html')

# --- Routes API ---

@app.route('/api/stats')
def api_stats():
    """API pour les statistiques globales"""
    stats = data_loader.get_global_stats()
    return jsonify(stats)

@app.route('/api/countries')
def api_countries():
    """API pour la liste des pays"""
    countries = data_loader.get_countries()
    return jsonify(countries)

@app.route('/api/time-series')
def api_time_series():
    """API pour les courbes temporelles (Global ou filtré par pays)"""
    country = request.args.get('country', 'Global')
    data = data_loader.get_time_series(country)
    return jsonify(data)

@app.route('/api/regions')
def api_regions():
    """API pour la comparaison régionale"""
    data = data_loader.get_latest_by_region()
    return jsonify(data)

@app.route('/api/prediction')
def api_prediction():
    """API pour la projection simple (Régression linéaire sur les 30 derniers jours)"""
    country = request.args.get('country', 'Global')
    
    # Récupérer les données historiques
    data = data_loader.get_time_series(country)
    if not data or 'confirmed' not in data:
        return jsonify({})
    
    # Préparation des données pour la régression
    # On utilise les indices de temps (0, 1, 2...) comme features
    y = np.array(data['confirmed'])
    X = np.arange(len(y)).reshape(-1, 1)
    
    # On prend les 30 derniers jours pour entraîner le modèle (tendance récente)
    lookback = 30
    if len(y) > lookback:
        X_train = X[-lookback:]
        y_train = y[-lookback:]
    else:
        X_train = X
        y_train = y
        
    model = LinearRegression()
    model.fit(X_train, y_train)
    
    # Prédiction pour les 7 prochains jours
    future_days = 7
    last_day_index = X[-1][0]
    X_future = np.arange(last_day_index + 1, last_day_index + 1 + future_days).reshape(-1, 1)
    y_pred = model.predict(X_future)
    
    # Empêcher les valeurs négatives (Clamp à 0)
    y_pred = np.maximum(y_pred, 0)
    
    # Dates futures
    last_date = pd.to_datetime(data['dates'][-1])
    future_dates = [(last_date + pd.Timedelta(days=i)).strftime('%Y-%m-%d') for i in range(1, future_days + 1)]
    
    return jsonify({
        'dates': future_dates,
        'predicted_confirmed': y_pred.astype(int).tolist()
    })

if __name__ == '__main__':
    app.run(debug=True)
