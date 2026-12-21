import React from 'react';
import {SuccessScreen} from '../../components/feedback/SuccessScreen';
import {PrimaryButton} from '../../components/buttons/PrimaryButton';
import {resetTo} from '../../navigation/navigationRef';
import {useRider} from '../../store/RiderContext';
import {colors} from '../../theme';
import {brand} from '../../brand';

export function ObDoneScreen() {
  const {actions} = useRider();

  return (
    <SuccessScreen
      gradient={[colors.primary, colors.primaryDark]}
      title="You're all set!"
      subtitle={`Your application is verified and approved. Welcome to the ${brand.displayName} rider fleet — time to start earning.`}
      footer={
        <PrimaryButton
          label="Go to Dashboard"
          variant="white"
          onPress={() => {
            actions.enterApp();
            resetTo('Main');
          }}
        />
      }
    />
  );
}
