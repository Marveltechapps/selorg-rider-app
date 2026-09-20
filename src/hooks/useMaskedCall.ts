import {useState} from 'react';
import {Alert} from 'react-native';
import {orderApi} from '../services/api/orderApi';

export type CallState = 'idle' | 'connecting' | 'error';

/**
 * Initiates a masked click-to-call via the backend (Exotel).
 * Exotel calls the rider's phone first, then bridges to the customer.
 * The rider never sees or dials the customer's real number.
 *
 * Usage:
 *   const {callState, requestCall} = useMaskedCall();
 *   <Button disabled={callState === 'connecting'} onPress={() => requestCall(orderId)} />
 */
export function useMaskedCall() {
  const [callState, setCallState] = useState<CallState>('idle');

  const requestCall = async (orderId: string) => {
    if (callState === 'connecting') {
      return;
    }
    setCallState('connecting');
    try {
      const result = await orderApi.requestCall(orderId);
      if (result.ok) {
        setCallState('idle');
        Alert.alert(
          '📞 Connecting your call',
          'Your phone will ring in a moment. Pick up to speak with the customer.',
          [{text: 'OK'}],
        );
      } else if (result.appCode === 'CALL_MASKING_UNAVAILABLE') {
        setCallState('idle');
        Alert.alert(
          'Call unavailable',
          'Masked calling is not set up for this region yet. Please use the chat instead.',
          [{text: 'OK'}],
        );
      } else {
        setCallState('error');
        Alert.alert('Call failed', result.error || 'Could not connect your call. Please try again.', [
          {text: 'OK', onPress: () => setCallState('idle')},
        ]);
      }
    } catch {
      setCallState('error');
      Alert.alert('Call failed', 'Network error. Please try again.', [
        {text: 'OK', onPress: () => setCallState('idle')},
      ]);
    }
  };

  return {callState, requestCall};
}
