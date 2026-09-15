import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useDeviceStore } from './useDeviceStore';
import { telemetryService } from './FirebaseTelemetryService';

interface PatientCardProps {
  deviceId: string;
  patientName: string;
}

export const PatientCard: React.FC<PatientCardProps> = ({ deviceId, patientName }) => {
  const current_weight_g = useDeviceStore((s) => s.current_weight_g);
  const initial_weight_g = useDeviceStore((s) => s.initial_weight_g);
  const percentage = useDeviceStore((s) => s.percentage);
  const status = useDeviceStore((s) => s.status);

  useEffect(() => {
    telemetryService.startListening(deviceId);
    return () => {
      telemetryService.stopListening();
    };
  }, [deviceId]);

  const handleNewBag = () => {
    telemetryService.resetBaseline();
  };

  const getStatusColor = () => {
    switch (status) {
      case 'NORMAL':
        return '#4CAF50';
      case 'CAUTION':
        return '#FFC107';
      case 'CRITICAL':
        return '#F44336';
      case 'DETECTING':
      default:
        return '#9E9E9E';
    }
  };

  const remainingLabel =
    status === 'DETECTING' ? 'Detecting Bag...' : `${Math.round(percentage)}%`;

  return (
    <View style={styles.card}>
      <Text style={styles.patientName}>{patientName}</Text>

      <View style={styles.statusContainer}>
        <Text style={styles.label}>Status:</Text>
        <Text style={[styles.statusText, { color: getStatusColor() }]}>{status}</Text>
      </View>

      <View style={styles.metricsContainer}>
        <View style={styles.metric}>
          <Text style={styles.label}>Live Weight</Text>
          <Text style={styles.value}>{Math.round(current_weight_g)}g</Text>
          <Text style={styles.hint}>current_weight_g</Text>
        </View>
        <View style={styles.metric}>
          <Text style={styles.label}>Locked Baseline</Text>
          <Text style={styles.value}>
            {initial_weight_g != null ? `${Math.round(initial_weight_g)}g` : '--'}
          </Text>
          <Text style={styles.hint}>
            {initial_weight_g != null ? 'initial_weight_g' : 'waiting for ≥150g'}
          </Text>
        </View>
      </View>

      <View style={styles.progressContainer}>
        <Text style={styles.percentageText}>{remainingLabel}</Text>
        <View style={styles.progressBarBackground}>
          <View
            style={[
              styles.progressBarFill,
              { width: `${percentage}%`, backgroundColor: getStatusColor() },
            ]}
          />
        </View>
      </View>

      <TouchableOpacity style={styles.resetButton} onPress={handleNewBag}>
        <Text style={styles.resetButtonText}>New Bag (Reset)</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginVertical: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  patientName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  label: {
    fontSize: 14,
    color: '#666',
    marginRight: 5,
  },
  statusText: {
    fontSize: 16,
    fontWeight: '700',
  },
  metricsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  metric: {
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    padding: 10,
    borderRadius: 8,
    flex: 0.48,
  },
  value: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginTop: 4,
  },
  hint: {
    fontSize: 11,
    color: '#999',
    marginTop: 4,
  },
  progressContainer: {
    marginBottom: 20,
  },
  percentageText: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
    color: '#333',
  },
  progressBarBackground: {
    height: 12,
    backgroundColor: '#E0E0E0',
    borderRadius: 6,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 6,
  },
  resetButton: {
    backgroundColor: '#2196F3',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  resetButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
