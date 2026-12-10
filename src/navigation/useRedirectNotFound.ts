import { useEffect } from 'react';
import { NavigationProp, ParamListBase, StackActions } from '@react-navigation/native';

/** Broken / stale deep links land on the not-found screen. */
export function useRedirectNotFoundWhen(
  navigation: NavigationProp<ParamListBase>,
  shouldRedirect: boolean,
) {
  useEffect(() => {
    if (!shouldRedirect) {
      return;
    }
    navigation.dispatch(StackActions.replace('NotFound'));
  }, [navigation, shouldRedirect]);
}
