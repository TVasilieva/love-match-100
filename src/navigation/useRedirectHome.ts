import { useEffect } from 'react';
import { NavigationProp, ParamListBase } from '@react-navigation/native';

/** Soft-landing for broken / stale deep links: send the user home. */
export function useRedirectHomeWhen(
  navigation: NavigationProp<ParamListBase>,
  shouldRedirect: boolean,
) {
  useEffect(() => {
    if (!shouldRedirect) {
      return;
    }
    navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
  }, [navigation, shouldRedirect]);
}
