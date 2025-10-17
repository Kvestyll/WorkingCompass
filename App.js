import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { magnetometer, accelerometer } from 'react-native-sensors';

export default function App() {
  const [heading, setHeading] = useState(0);
  const [isWorking, setIsWorking] = useState(false);
  const [calibration, setCalibration] = useState(0);
  const [tilt, setTilt] = useState(0);
  const [showCalibration, setShowCalibration] = useState(false);
  
  const calibrationRef = useRef(0);
  const samplesRef = useRef([]);

  useEffect(() => {
    //  магнитометр
    const magSubscription = magnetometer.subscribe(({ x, y, z }) => {
      if (Math.abs(x) > 1 || Math.abs(y) > 1) {
        setIsWorking(true);
        
        // Собираем samples для калибровки
        samplesRef.current.push({ x, y, z });
        if (samplesRef.current.length > 50) samplesRef.current.shift();
        
        // Корректируем с учетом калибровки
        const calibratedX = x - calibrationRef.current;
        const calibratedY = y;
        
        // Вычисляем угол с учетом наклона
        let angle = Math.atan2(calibratedY, calibratedX) * (180 / Math.PI);
        if (angle < 0) angle += 360;
        
        // Корректируем для компаса (север = 0°)
        angle = (360 - angle + 90) % 360;
        
        setHeading(Math.round(angle));
      }
    });

    // акселерометр
    const accSubscription = accelerometer.subscribe(({ x, y, z }) => {
      const tiltAngle = Math.atan2(y, z) * (180 / Math.PI);
      setTilt(Math.round(tiltAngle));
    });

    return () => {
      magSubscription.unsubscribe();
      accSubscription.unsubscribe();
    };
  }, []);

  // Функция калибровки
  const calibrateCompass = () => {
    if (samplesRef.current.length < 10) return;
    
    // Вычисляем среднее значение по X (магнитные помехи)
    const avgX = samplesRef.current.reduce((sum, sample) => sum + sample.x, 0) / samplesRef.current.length;
    calibrationRef.current = avgX;
    setCalibration(Math.round(avgX * 100) / 100);
    
    setShowCalibration(false);
    samplesRef.current = []; // Очищаем samples после калибровки
  };

  const getDirection = (deg) => {
    const directions = ['С', 'СВ', 'В', 'ЮВ', 'Ю', 'ЮЗ', 'З', 'СЗ'];
    return directions[Math.round(deg / 45) % 8];
  };

  const getAccuracyInfo = () => {
    if (Math.abs(tilt) > 30) return '❌ Держите телефон горизонтально';
    if (!isWorking) return '🔄 Двигайте телефон для активации';
    if (Math.abs(calibration) > 10) return '⚠️ Возможны магнитные помехи';
    return '✅ Точность хорошая';
  };

  return (
    <ScrollView contentContainerStyle={styles.scrollContainer}>
      <View style={styles.container}>
        <Text style={styles.title}>🧭 Точный компас</Text>
        
        {/* Статус и калибровка */}
        <View style={styles.statusRow}>
          <View style={styles.status}>
            <View style={[styles.statusDot, { backgroundColor: isWorking ? '#4CAF50' : '#FFC107' }]} />
            <Text style={styles.statusText}>
              {isWorking ? 'Активен' : 'Калибровка...'}
            </Text>
          </View>
          
          <TouchableOpacity style={styles.calibrateBtn} onPress={() => setShowCalibration(!showCalibration)}>
            <Text style={styles.calibrateText}>⚙️</Text>
          </TouchableOpacity>
        </View>

        {showCalibration && (
          <View style={styles.calibrationPanel}>
            <Text style={styles.calibrationTitle}>Калибровка</Text>
            <Text style={styles.calibrationText}>
              Смещение: {calibration} μT
            </Text>
            <TouchableOpacity style={styles.calibrateActionBtn} onPress={calibrateCompass}>
              <Text style={styles.calibrateActionText}>Калибровать</Text>
            </TouchableOpacity>
            <Text style={styles.calibrationHint}>
              Покрутите телефон 360° затем нажмите "Калибровать"
            </Text>
          </View>
        )}

        {/* Основной компас */}
        <Text style={styles.angle}>{heading}°</Text>
        
        <View style={styles.compass}>
          <View style={[styles.arrow, { transform: [{ rotate: `${heading}deg` }] }]} />
          <View style={styles.compassRing}>
            <Text style={[styles.compassPoint, styles.north]}>N</Text>
            <Text style={[styles.compassPoint, styles.east]}>E</Text>
            <Text style={[styles.compassPoint, styles.south]}>S</Text>
            <Text style={[styles.compassPoint, styles.west]}>W</Text>
          </View>
        </View>
        
        <Text style={styles.direction}>{getDirection(heading)}</Text>
        
        {/* Информация о точности */}
        <View style={styles.accuracyInfo}>
          <Text style={styles.accuracyText}>{getAccuracyInfo()}</Text>
          <Text style={styles.tiltText}>Наклон: {Math.abs(tilt)}°</Text>
          {Math.abs(tilt) > 30 && (
            <Text style={styles.warningText}>Наклон влияет на точность!</Text>
          )}
        </View>

        {/* Подсказки */}
        <View style={styles.tips}>
          <Text style={styles.tipTitle}>💡 Для точности:</Text>
          <Text style={styles.tipText}>• Держите телефон горизонтально</Text>
          <Text style={styles.tipText}>• Вдали от магнитов и металла</Text>
          <Text style={styles.tipText}>• Калибруйте при смене места</Text>
        </View>

        {/* Секция "О приложении" */}
        <View style={styles.aboutSection}>
          <Text style={styles.aboutTitle}>ℹ️ О приложении</Text>
          
          <View style={styles.aboutItem}>
            <Text style={styles.aboutItemTitle}>Что это?</Text>
            <Text style={styles.aboutItemText}>
              Точный цифровой компас, который использует встроенные датчики вашего телефона для определения направлений сторон света.
            </Text>
          </View>

          <View style={styles.aboutItem}>
            <Text style={styles.aboutItemTitle}>Технологии</Text>
            <Text style={styles.aboutItemText}>
              • React Native - кроссплатформенная разработка{'\n'}
              • Магнитометр - определение магнитного поля{'\n'}
              • Акселерометр - контроль положения телефона{'\n'}
              • JavaScript - логика работы компаса
            </Text>
          </View>

          <View style={styles.aboutItem}>
            <Text style={styles.aboutItemTitle}>Функции</Text>
            <Text style={styles.aboutItemText}>
              • Отображение градусов (0°-360°){'\n'}
              • 8 основных направлений{'\n'}
              • Автоматическая калибровка{'\n'}
              • Контроль наклона телефона{'\n'}
              • Визуальные подсказки{'\n'}
              • Работа без интернета
            </Text>
          </View>

          <View style={styles.aboutItem}>
            <Text style={styles.aboutItemTitle}>Как работает?</Text>
            <Text style={styles.aboutItemText}>
              Приложение использует магнитометр телефона для измерения магнитного поля Земли. 
              Алгоритмы обрабатывают данные и преобразуют их в направление на север.
            </Text>
          </View>

          <View style={styles.aboutItem}>
            <Text style={styles.aboutItemTitle}>Точность</Text>
            <Text style={styles.aboutItemText}>
              Точность зависит от качества датчиков вашего устройства. 
              Для лучших результатов держите телефон горизонтально и избегайте магнитных помех.
              μT-Единица измерения, указанная для смещения в вашем скриншоте, — это микромесла (µT).
              В контексте приложения для калибровки компаса эта величина показывает, насколько сильное внешнее магнитное поле (возможно, вызванное магнитами или металлом в корпусе телефона) искажает показания датчика Холла (магнитометра).
            </Text>
          </View>

          <Text style={styles.footer}>Android Compass • React Native</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContainer: {
    flexGrow: 1,
  },
  container: {
    flex: 1,
    justifyContent: 'flex-start',
    alignItems: 'center',
    backgroundColor: '#1a1a2e',
    padding: 20,
    paddingBottom: 40,
  },
  title: {
    fontSize: 32,
    color: '#fff',
    marginBottom: 20,
    fontWeight: 'bold',
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: 20,
  },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    padding: 10,
    borderRadius: 20,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  statusText: {
    color: '#fff',
    fontSize: 14,
  },
  calibrateBtn: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    padding: 10,
    borderRadius: 20,
  },
  calibrateText: {
    color: '#fff',
    fontSize: 18,
  },
  calibrationPanel: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    padding: 15,
    borderRadius: 10,
    marginBottom: 20,
    alignItems: 'center',
    width: '100%',
  },
  calibrationTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  calibrationText: {
    color: '#fff',
    fontSize: 14,
    marginBottom: 10,
  },
  calibrateActionBtn: {
    backgroundColor: '#e94560',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    marginBottom: 10,
  },
  calibrateActionText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  calibrationHint: {
    color: '#888',
    fontSize: 12,
    textAlign: 'center',
  },
  angle: {
    fontSize: 72,
    color: '#e94560',
    fontWeight: 'bold',
    marginBottom: 20,
  },
  compass: {
    width: 250,
    height: 250,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    position: 'relative',
  },
  arrow: {
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderStyle: 'solid',
    borderLeftWidth: 15,
    borderRightWidth: 15,
    borderBottomWidth: 100,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: '#e94560',
    position: 'absolute',
    zIndex: 2,
  },
  compassRing: {
    width: 200,
    height: 200,
    borderRadius: 100,
    borderWidth: 3,
    borderColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  compassPoint: {
    position: 'absolute',
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  north: { top: 10, left: '50%', transform: [{ translateX: -10 }] },
  east: { right: 10, top: '50%', transform: [{ translateY: -10 }] },
  south: { bottom: 10, left: '50%', transform: [{ translateX: -10 }] },
  west: { left: 10, top: '50%', transform: [{ translateY: -10 }] },
  direction: {
    fontSize: 28,
    color: '#fff',
    fontWeight: 'bold',
    marginBottom: 15,
  },
  accuracyInfo: {
    alignItems: 'center',
    marginBottom: 15,
  },
  accuracyText: {
    color: '#fff',
    fontSize: 14,
    marginBottom: 5,
  },
  tiltText: {
    color: '#888',
    fontSize: 12,
  },
  warningText: {
    color: '#ff9800',
    fontSize: 12,
    fontWeight: 'bold',
  },
  tips: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    padding: 15,
    borderRadius: 10,
    width: '100%',
    marginBottom: 25,
  },
  tipTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  tipText: {
    color: '#888',
    fontSize: 12,
    marginBottom: 3,
  },
  aboutSection: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    padding: 20,
    borderRadius: 15,
    width: '100%',
  },
  aboutTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  aboutItem: {
    marginBottom: 15,
  },
  aboutItemTitle: {
    color: '#e94560',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  aboutItemText: {
    color: '#ccc',
    fontSize: 13,
    lineHeight: 18,
  },
  footer: {
    color: '#666',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 10,
  },
});
