import { registerRootComponent } from 'expo';
import { AppRegistry } from 'react-native';

import App from './App';
import StandaloneUrgentAlarmScreen from './src/screens/StandaloneUrgentAlarmScreen';

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);

// Register the standalone urgent alarm screen for use by native UrgentAlarmActivity
// This allows the native activity to render this React Native component
AppRegistry.registerComponent('UrgentAlarmScreen', () => StandaloneUrgentAlarmScreen);
