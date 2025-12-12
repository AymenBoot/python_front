import pandas as pd
import os

class DataLoader:
    def __init__(self, csv_path='full_grouped.csv'):
        # Initialiser le chemin du fichier (relatif ou absolu)
        base_dir = os.path.dirname(os.path.abspath(__file__))
        self.file_path = os.path.join(base_dir, csv_path)
        self.df = None
        self.load_data()

    def load_data(self):
        """Charge et nettoie les données."""
        try:
            self.df = pd.read_csv(self.file_path)
            
            # Conversion de la date
            self.df['Date'] = pd.to_datetime(self.df['Date'])
            
            # Renommage des colonnes pour la consistance si nécessaire
            # Les colonnes attendues sont: Date, Country/Region, Confirmed, Deaths, Recovered, Active, ...
            
            print("Données chargées avec succès.")
        except Exception as e:
            print(f"Erreur lors du chargement des données : {e}")
            self.df = pd.DataFrame()

    def get_global_stats(self):
        """Retourne les dernières statistiques globales."""
        if self.df.empty:
            return {}
        
        # On prend la dernière date disponible
        latest_date = self.df['Date'].max()
        latest_data = self.df[self.df['Date'] == latest_date]
        
        total_confirmed = int(latest_data['Confirmed'].sum())
        total_deaths = int(latest_data['Deaths'].sum())
        total_recovered = int(latest_data['Recovered'].sum())
        total_active = int(latest_data['Active'].sum())
        
        return {
            'date': latest_date.strftime('%Y-%m-%d'),
            'confirmed': total_confirmed,
            'deaths': total_deaths,
            'recovered': total_recovered,
            'active': total_active
        }

    def get_countries(self):
        """Retourne la liste des pays disponibles."""
        if self.df.empty:
            return []
        return sorted(self.df['Country/Region'].unique().tolist())

    def get_time_series(self, country=None):
        """Retourne les séries temporelles pour un pays donné ou globalement."""
        if self.df.empty:
            return []

        if country and country != 'Global':
            df_filtered = self.df[self.df['Country/Region'] == country]
        else:
            df_filtered = self.df

        # Groupement par date pour avoir les totaux journaliers
        grouped = df_filtered.groupby('Date')[['Confirmed', 'Deaths', 'Recovered', 'Active']].sum().reset_index()
        
        # S'assurer que les données sont triées par date
        grouped = grouped.sort_values('Date')

        return {
            'dates': grouped['Date'].dt.strftime('%Y-%m-%d').tolist(),
            'confirmed': grouped['Confirmed'].tolist(),
            'deaths': grouped['Deaths'].tolist(),
            'recovered': grouped['Recovered'].tolist(),
            'active': grouped['Active'].tolist()
        }

    def get_latest_by_region(self):
        """Retourne les données par région (WHO Region) pour la dernière date."""
        if self.df.empty:
            return {}
        
        latest_date = self.df['Date'].max()
        df_latest = self.df[self.df['Date'] == latest_date]
        
        grouped = df_latest.groupby('WHO Region')[['Confirmed', 'Deaths', 'Recovered']].sum().reset_index()
        
        return {
            'regions': grouped['WHO Region'].tolist(),
            'confirmed': grouped['Confirmed'].tolist(),
            'deaths': grouped['Deaths'].tolist(),
            'recovered': grouped['Recovered'].tolist()
        }
