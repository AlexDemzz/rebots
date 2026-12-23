import { AndroidConfig, withAndroidStyles } from "expo/config-plugins";

/**
 * Android draws its own box behind every text field, which shows through the app's translucent
 * fill. React Native only covers it when the field's color is opaque.
 */
const withPlainTextFields = (config) =>
  withAndroidStyles(config, (styles) => {
    styles.modResults = AndroidConfig.Styles.assignStylesValue(
      styles.modResults,
      {
        add: true,
        name: "android:editTextBackground",
        value: "@null",
        parent: AndroidConfig.Styles.getAppThemeGroup(),
      }
    );
    return styles;
  });

export default withPlainTextFields;
