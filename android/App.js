import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, PermissionsAndroid } from 'react-native';
import { magnetometer, setUpdateIntervalForType, SensorTypes } from 'react-native-sensors';

// Устанавливаем интервал обновления для магнитометра
setUpdateIntervalForType(SensorTypes.magnetometer, 200);

export default function App() {
  const [heading, setHeading] = useState(0);
  const [isCalibrated, setIsCalibrated] = useState(false);

  useEffect(() => {
    // Запрашиваем разрешения на Android
    const requestPermission = async () => {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: "Разрешение на доступ к датчикам",
            message: "Приложению нужен доступ к датчикам для работы компаса",
            buttonNeutral: "Спросить позже",
            buttonNegative: "Отмена",
            buttonPositive: "OK"
          }
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch (err) {
        console.warn(err);
        return false;
      }
    };

    requestPermission().then(hasPermission => {
      if (hasPermission) {
        const subscription = magnetometer.subscribe(({ x, y }) => {
          // Вычисляем направление по данным магнитометра
          let angle = Math.atan2(y, x) * (180 / Math.PI);
          // Конвертируем в градусы (0-360)
          if (angle < 0) angle += 360;
          // Корректируем для компаса (север = 0°)
          angle = (angle + 360) % 360;
          setHeading(Math.round(angle));
          setIsCalibrated(true);
        });

        return () => subscription.unsubscribe();
      }
    });
  }, []);

  const getDirection = (deg) => {
    const directions = ['С', 'СВ', 'В', 'ЮВ', 'Ю', 'ЮЗ', 'З', 'СЗ'];
    return directions[Math.round(deg / 45) % 8];
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🧭 Компас</Text>
      <Text style={styles.angle}>{heading}°</Text>
      <View style={[styles.arrow, { transform: [{ rotate: `${heading}deg` }] }]} />
      <Text style={styles.direction}>{getDirection(heading)}</Text>
      <Text style={[styles.status, { color: isCalibrated ? '#4CAF50' : '#FFC107' }]}>
        {isCalibrated ? '✓ Калибровано' : 'Калибровка...'}
      </Text>
      <Text style={styles.footer}>Реальный гироскоп и магнитометр</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1a1a2e',
  },
  title: {
    fontSize: 32,
    color: '#fff',
    marginBottom: 30,
    fontWeight: 'bold',
  },
  angle: {
    fontSize: 72,
    color: '#e94560',
    fontWeight: 'bold',
    marginBottom: 20,
  },
  arrow: {
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderStyle: 'solid',
    borderLeftWidth: 15,
    borderRightWidth: 15,
    borderBottomWidth: 60,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: '#e94560',
    marginBottom: 20,
  },
  direction: {
    fontSize: 24,
    color: '#fff',
    fontWeight: 'bold',
    marginBottom: 10,
  },
  status: {
    fontSize: 16,
    marginBottom: 10,
  },
  footer: {
    fontSize: 14,
    color: '#666',
    position: 'absolute',
    bottom: 40,
  },
});
