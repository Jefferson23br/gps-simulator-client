import axios from 'axios';
import * as Location from 'expo-location';
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Button, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';

// --- Interfaces (Tipos) ---
interface Step { lat: number; lng: number; timestamp: number; }
interface SuccessResponse { totalDurationSeconds: number; steps: Step[]; }
type ResultState = { success: SuccessResponse } | { error: string } | null;
interface Coordinate { latitude: number; longitude: number; }

const API_URL = 'https://simulador-gps-backend.onrender.com/simulate-route';

export default function App() {
  const [origin, setOrigin] = useState('Rua Bernadino de Campos, 511, Centro, Ribeirão Preto, SP');
  const [destination, setDestination] = useState('Bosque Municipal, Ribeirão Preto, SP');
  const [speed, setSpeed] = useState('80');

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ResultState>(null);
  const [routeCoordinates, setRouteCoordinates] = useState<Coordinate[]>([]);
  
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationStep, setSimulationStep] = useState(0);
  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    Location.requestForegroundPermissionsAsync().then(({ status }) => {
      if (status !== 'granted') {
        Alert.alert('Permissão Negada', 'A permissão de localização é necessária para o app funcionar.');
      }
    });

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      // stopMockingAsync removido do cleanup para evitar erro no build
    };
  }, []);

  const handleStartSimulation = async () => {
    if (isSimulating) stopGpsSimulation();
    
    setLoading(true);
    setResult(null);
    setRouteCoordinates([]);

    try {
      const response = await axios.post<SuccessResponse>(API_URL, { origin, destination, speedKmh: Number(speed) });
      setResult({ success: response.data });
      const coords = response.data.steps.map((step: Step) => ({ latitude: step.lat, longitude: step.lng }));
      setRouteCoordinates(coords);
    } catch (error) {
      console.error(error);
      setResult({ error: 'Falha ao conectar com o servidor.' });
    } finally {
      setLoading(false);
    }
  };
  
  const startGpsSimulation = async () => {
    if (routeCoordinates.length === 0) return;

    try {
      const locAny = Location as any; // Casting para evitar erro de tipo
      if (locAny.enableNetworkProviderAsync) {
        await locAny.enableNetworkProviderAsync();
      }
      setIsSimulating(true);
      setSimulationStep(0);

      intervalRef.current = setInterval(() => {
        setSimulationStep((currentStep: number) => {
          const nextStep = currentStep + 1;
          if (nextStep >= routeCoordinates.length) {
            stopGpsSimulation();
            return currentStep;
          }
          
          const newLocation = routeCoordinates[nextStep];
          
          if (locAny.setMockedLocationsAsync) {
            locAny.setMockedLocationsAsync([{
              coords: newLocation,
              timestamp: Date.now()
            }]);
          } else {
            Alert.alert("Função não suportada", "A simulação de GPS não é suportada nesta versão do Expo Go. Considere criar um 'development client'.");
            stopGpsSimulation();
          }
          
          return nextStep;
        });
      }, 1000);
    } catch (e: any) {
      Alert.alert("Erro ao Iniciar Simulação", "Verifique se este app está definido como o 'app de local fictício' nas Opções do Desenvolvedor. Erro: " + e.message);
    }
  };

  const stopGpsSimulation = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setIsSimulating(false);

    const locAny = Location as any; // Casting para evitar erro de tipo
    if (locAny.stopMockingAsync) {
      locAny.stopMockingAsync();
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Simulador de Rota GPS</Text>
      <TextInput style={styles.input} placeholder="Origem" value={origin} onChangeText={setOrigin} />
      <TextInput style={styles.input} placeholder="Destino" value={destination} onChangeText={setDestination} />
      <TextInput style={styles.input} placeholder="Velocidade (km/h)" value={speed} onChangeText={setSpeed} keyboardType="numeric" />
      <Button title={loading ? "Calculando Rota..." : "Calcular Rota"} onPress={handleStartSimulation} disabled={loading} />
      {result && (
        <View style={styles.resultContainer}>
          {'success' in result && result.success ? (
            <Text style={styles.resultText}>
              Sucesso! Rota recebida com {result.success.steps.length} passos.
              Duração total: {Math.round(result.success.totalDurationSeconds / 60)} minutos.
            </Text>
          ) : 'error' in result && result.error ? (
            <Text style={styles.errorText}>{result.error}</Text>
          ) : null}
        </View>
      )}
      {routeCoordinates.length > 0 && !loading && (
        <View style={styles.simulationContainer}>
          {isSimulating ? (
            <>
              <Text style={styles.statusText}>
                Simulando... Passo {simulationStep + 1} de {routeCoordinates.length}
              </Text>
              <Button title="Parar Simulação" onPress={stopGpsSimulation} color="#c62828" />
            </>
          ) : (
            <Button title="Iniciar Trajeto Falso" onPress={startGpsSimulation} color="#2e7d32" />
          )}
        </View>
      )}
      {routeCoordinates.length > 0 && (
        <MapView
          style={styles.map}
          initialRegion={{
            latitude: routeCoordinates[0].latitude,
            longitude: routeCoordinates[0].longitude,
            latitudeDelta: 0.0922,
            longitudeDelta: 0.0421,
          }}>
          <Polyline coordinates={routeCoordinates} strokeColor="#1a73e8" strokeWidth={5} />
          <Marker coordinate={routeCoordinates[0]} title="Partida" />
          <Marker coordinate={routeCoordinates[routeCoordinates.length - 1]} title="Destino" />
        </MapView>
      )}
    </ScrollView>
  );
}

// Estilos
const styles = StyleSheet.create({
  simulationContainer: { width: '100%', marginTop: 15, padding: 10, backgroundColor: '#fff', borderRadius: 8, borderColor: '#ddd', borderWidth: 1, alignItems: 'center' },
  statusText: { fontSize: 16, marginBottom: 10, fontWeight: 'bold' },
  container: { flexGrow: 1, backgroundColor: '#f5f5f5', alignItems: 'center', justifyContent: 'center', padding: 20 },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20 },
  input: { width: '100%', height: 50, borderColor: '#ccc', borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, marginBottom: 15, backgroundColor: '#fff' },
  resultContainer: { marginTop: 20, padding: 10, width: '100%', backgroundColor: '#e8f5e9', borderColor: '#a5d6a7', borderWidth: 1, borderRadius: 8 },
  resultText: { fontSize: 16, color: '#2e7d32', textAlign: 'center' },
  errorText: { fontSize: 16, color: 'red' },
  map: { width: '100%', height: 400, marginTop: 20, borderRadius: 8 },
});
