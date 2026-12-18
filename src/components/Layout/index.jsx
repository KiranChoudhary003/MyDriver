import React from 'react';
import { View, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Header from '../Header';
import BottomTab from '../BottomTab';
import { createStackNavigator } from '@react-navigation/stack';
import Home from '../Home/index.jsx';
import Services from '../Services/index.jsx';
import Activity from '../Activity/index.jsx';
import Account from '../Account/index.jsx';
import { colors } from '../../theme';

const InnerStack = createStackNavigator();

const Layout = () => {
    return (
        <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
            <View style={styles.container}>
                <View style={styles.header}>
                    <Header />
                </View>

                <View style={styles.body}>
                    <InnerStack.Navigator
                        screenOptions={{
                            headerShown: false,
                            animation: 'none',
                            cardStyle: { backgroundColor: colors.background },
                        }}
                    >
                        <InnerStack.Screen name="Home" component={Home} />
                        <InnerStack.Screen name="Services" component={Services} />
                        <InnerStack.Screen name="Activity" component={Activity} />
                        <InnerStack.Screen name="Account" component={Account} />
                    </InnerStack.Navigator>
                </View>

                <View style={styles.footer}>
                    <BottomTab />
                </View>
            </View>
        </SafeAreaView>
    );
};

export default Layout;

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: '#fff',
    },
    container: {
        flex: 1,
    },
    header: {
        minHeight: 60,
        justifyContent: 'center',
        alignItems: 'stretch',
        backgroundColor: '#fff',
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: colors.border,
    },
    body: {
        flex: 1,
        backgroundColor: colors.background,
    },
    footer: {
        minHeight: 60,
        justifyContent: 'center',
        alignItems: 'center',
    },
});
