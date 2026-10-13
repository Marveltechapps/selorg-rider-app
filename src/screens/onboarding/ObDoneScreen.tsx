import React from 'react';
import {brandConfig} from '../../brands';
import {SuccessScreen} from '../../components/feedback/SuccessScreen';
import {PrimaryButton} from '../../components/buttons/PrimaryButton';
import {resetTo} from '../../navigation/navigationRef';
import {useRider} from '../../store/RiderContext';
import {colors} from '../../theme';

export function ObDoneScreen() {
  const {actions} = useRider();

  return (
    <SuccessScreen
      gradient={[colors.heroStart, colors.heroEnd]}
      title="You're all set!"
      subtitle={`Your application is verified and approved. Welcome to the ${brandConfig.name} rider fleet — time to start earning.`}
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
