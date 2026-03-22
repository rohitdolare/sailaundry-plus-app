import type { MutableRefObject, RefObject } from 'react';
import { useCallback, useRef } from 'react';
import {
  Dimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Platform,
  ScrollView,
  View,
} from 'react-native';

const FOCUS_DELAY_MS = Platform.OS === 'ios' ? 360 : 200;
const MARGIN_ABOVE_KEYBOARD = 16;

type Options = {
  /** Set synchronously in Keyboard show/hide listeners (same values as keyboard overlay padding). */
  keyboardHeightRef: MutableRefObject<number>;
};

/**
 * Scrolls a focused field above the keyboard using measureInWindow + scrollTo
 * (works with the New Architecture; avoids measureLayout/findNodeHandle on ScrollView).
 */
export function useScrollFieldAboveKeyboard({ keyboardHeightRef }: Options) {
  const scrollRef = useRef<ScrollView>(null);
  const scrollYRef = useRef(0);

  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollYRef.current = e.nativeEvent.contentOffset.y;
  }, []);

  const scrollFieldIntoView = useCallback(
    (fieldRef: RefObject<View | null>) => {
      const field = fieldRef.current;
      const scroll = scrollRef.current;
      if (!field || !scroll) return;

      const measure = (kb: number) => {
        const windowH = Dimensions.get('window').height;
        const visibleBottom = windowH - kb - MARGIN_ABOVE_KEYBOARD;

        field.measureInWindow((_x, y, _w, h) => {
          const bottom = y + h;
          if (bottom > visibleBottom) {
            const delta = bottom - visibleBottom;
            scroll.scrollTo({ y: scrollYRef.current + delta, animated: true });
          }
        });
      };

      const run = () => {
        let kb = keyboardHeightRef.current;
        if (kb <= 0) {
          // Focus can fire before keyboardWillShow / keyboardDidShow updates the ref.
          setTimeout(() => {
            kb = keyboardHeightRef.current;
            if (kb > 0) measure(kb);
          }, 220);
          return;
        }
        measure(kb);
      };

      setTimeout(run, FOCUS_DELAY_MS);
    },
    [keyboardHeightRef],
  );

  return { scrollRef, onScroll, scrollFieldIntoView };
}
