import { requireOptionalNativeModule } from 'expo';

type LoveMatchExitNative = {
  exit: () => void;
};

export default requireOptionalNativeModule<LoveMatchExitNative>('LoveMatchExit');
