import axios from 'axios';
import { useState } from 'react';
import { ActivityIndicator, Button, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

// --- MUITO IMPORTANTE: CONFIGURE O IP AQUI ---
// 1. Verifique se o seu backend Node.js está rodando.
// 2. Abra o terminal no seu computador e digite `ipconfig` (Windows) ou `ifconfig` (Mac/Linux).
// 3. Pegue o seu "Endereço IPv4" (algo como 192.168.0.10) e coloque no lugar de "SEU_IP_AQUI".
const API_URL = 'https://simulador-gps-backend.onrender.com/simulate-route';

export default function App() {
  // Estados para guardar os dados dos campos de texto
  const [origin, setOrigin] = useState('Ribeirão Shopping, Ribeirão Preto, SP');
  const [destination, setDestination] = useState('Bosque Municipal, Ribeirão Preto, SP');
  const [speed, setSpeed] = useState('80');

  // Estado para o resultado e para o status de carregamento
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  // Função chamada quando o botão é pressionado
  const handleStartSimulation = async () => {
    if (!origin || !destination || !speed) {
      setResult({ error: 'Por favor, preencha todos os campos.' });
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      // Fazendo a chamada POST para o nosso backend com axios
      const response = await axios.post(API_URL, {
        origin: origin,
        destination: destination,
        speedKmh: Number(speed),
      });

      // Sucesso! Guarda a resposta no estado
      setResult({ success: response.data });

    } catch (error) {
      // Erro! Guarda a mensagem de erro no estado
      console.error(error);
      setResult({ error: 'Falha ao conectar com o servidor. Verifique o IP e se o servidor está rodando.' });
    } finally {
      // Garante que o loading pare, independente de sucesso ou erro
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Simulador de Rota GPS</Text>

      <TextInput
        style={styles.input}
        placeholder="Origem"
        value={origin}
        onChangeText={setOrigin}
      />
      <TextInput
        style={styles.input}
        placeholder="Destino"
        value={destination}
        onChangeText={setDestination}
      />
      <TextInput
        style={styles.input}
        placeholder="Velocidade (km/h)"
        value={speed}
        onChangeText={setSpeed}
        keyboardType="numeric"
      />

      <Button
        title={loading ? "Calculando..." : "Iniciar Simulação"}
        onPress={handleStartSimulation}
        disabled={loading}
      />

      {/* Exibe o ActivityIndicator enquanto estiver carregando */}
      {loading && <ActivityIndicator size="large" color="#0000ff" style={{ marginTop: 20 }} />}

      {/* Exibe o resultado quando a chamada terminar */}
      {result && (
        <View style={styles.resultContainer}>
          {result.success ? (
            <Text style={styles.resultText}>
              Sucesso! Rota recebida com {result.success.steps.length} passos.
              Duração total: {Math.round(result.success.totalDurationSeconds / 60)} minutos.
            </Text>
          ) : (
            <Text style={styles.errorText}>{result.error}</Text>
          )}
        </View>
      )}
    </ScrollView>
  );
}

// Estilos para a interface
const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#f5f5f5',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  input: {
    width: '100%',
    height: 50,
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    marginBottom: 15,
    backgroundColor: '#fff',
  },
  resultContainer: {
    marginTop: 20,
    padding: 10,
    width: '100%',
    borderColor: '#ddd',
    borderWidth: 1,
    borderRadius: 8,
  },
  resultText: {
    fontSize: 16,
    color: 'green',
  },
  errorText: {
    fontSize: 16,
    color: 'red',
  },
});