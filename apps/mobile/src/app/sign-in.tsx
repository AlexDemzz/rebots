import { useForm } from "@tanstack/react-form";
import * as WebBrowser from "expo-web-browser";
import { Description } from "heroui-native/description";
import { FieldError } from "heroui-native/field-error";
import { Input } from "heroui-native/input";
import { InputOTP } from "heroui-native/input-otp";
import type { InputOTPRef } from "heroui-native/input-otp";
import { Label } from "heroui-native/label";
import { TextField } from "heroui-native/text-field";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { BackHandler, Keyboard, Text, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/button";
import { SocialLogo } from "@/components/ui/social-logo";
import { Wordmark } from "@/components/ui/wordmark";
import { authClient } from "@/lib/auth-client";
import { API_URL } from "@/lib/env";
import { clearQueryCache } from "@/lib/query-client";
import {
  SOCIAL_NAME,
  SOCIAL_PROVIDERS,
  signInWith,
} from "@/lib/social-sign-in";
import type { SocialProvider } from "@/lib/social-sign-in";
import { useNow } from "@/lib/use-now";

const CODE_LENGTH = 6;
const SLOTS = Array.from({ length: CODE_LENGTH }, (_, index) => index);
const RESEND_AFTER_SECONDS = 30;
/** The server's code for an address that was sent too many codes, by anyone. */
const TOO_MANY_CODES = "TOO_MANY_CODES";

const CODE_INPUT = {
  // The field keeps its own text: one sent back late would erase the digits typed since.
  value: undefined,
  autoFocus: true,
  autoComplete: "one-time-code",
  textContentType: "oneTimeCode",
  // Android's drop under the cursor belongs to the invisible field, not to the box that is active.
  selectionHandleColor: "transparent",
} as const;

/** HeroUI's own drops what is typed faster than it renders, because it takes it for a broken paste. */
const digitsOf = (text: string) => text.replaceAll(/\D/gu, "");

/** zod's own rule, which the server applies. zod itself would be a tenth of the app's code. */
const EMAIL =
  /^(?:[\w'+-]+\.)*[\w'+-]*[\w+-]@(?:[a-z\d][a-z\d-]*\.)+[a-z]{2,}$/iu;
const CODE = /^\d{6}$/u;

const checkEmail = ({ value }: { value: { email: string } }) =>
  EMAIL.test(value.email.trim())
    ? undefined
    : { fields: { email: "Enter the email you want codes sent to" } };

const checkCode = ({ value }: { value: { code: string } }) =>
  CODE.test(value.code)
    ? undefined
    : { fields: { code: `Enter the ${CODE_LENGTH} digits from the email` } };

const sendCode = async (email: string) => {
  const { error } = await authClient.emailOtp.sendVerificationOtp({
    email,
    type: "sign-in",
  });
  return {
    refusal: error
      ? (error.message ?? "Unable to send the code. Try again.")
      : null,
    // An earlier code still works, so the way to type it stays open.
    hasCode: !error || error.code === TOO_MANY_CODES,
  };
};

/** Where a code is on its way to, or why none was sent this time. */
interface SentTo {
  email: string;
  notice: string | null;
}

const EmailStep = ({ onSent }: { onSent: (to: SentTo) => void }) => {
  const [refusal, setRefusal] = useState<string | null>(null);
  const form = useForm({
    defaultValues: { email: "" },
    validators: { onSubmit: checkEmail },
    onSubmit: async ({ value }) => {
      const email = value.email.trim().toLowerCase();
      const sent = await sendCode(email);
      if (sent.hasCode) {
        onSent({ email, notice: sent.refusal });
        return;
      }
      setRefusal(sent.refusal);
    },
  });

  return (
    <View className="gap-4">
      <form.Field name="email">
        {(field) => {
          const error = refusal ?? field.state.meta.errors[0];
          return (
            <TextField isInvalid={Boolean(error)}>
              <Label>Email</Label>
              <Input
                // The same look as the primary one, without the shadow Android shows through its fill.
                variant="secondary"
                autoCapitalize="none"
                autoComplete="email"
                autoCorrect={false}
                inputMode="email"
                placeholder="you@example.com"
                returnKeyType="send"
                textContentType="emailAddress"
                onBlur={field.handleBlur}
                onChangeText={field.handleChange}
                onSubmitEditing={() => {
                  form.handleSubmit();
                }}
              />
              <FieldError>{error}</FieldError>
            </TextField>
          );
        }}
      </form.Field>
      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(isSubmitting) => (
          <Button
            size="lg"
            isDisabled={isSubmitting}
            onPress={() => {
              form.handleSubmit();
            }}
          >
            {isSubmitting ? "Sending…" : "Send code"}
          </Button>
        )}
      </form.Subscribe>
    </View>
  );
};

const ResendButton = ({ onResend }: { onResend: () => Promise<boolean> }) => {
  const [sentAt, setSentAt] = useState(() => Date.now());
  const now = useNow(1000);
  const left = Math.max(
    0,
    RESEND_AFTER_SECONDS - Math.floor((now - sentAt) / 1000)
  );
  return (
    <Button
      variant="secondary"
      size="lg"
      className="flex-1"
      isDisabled={left > 0}
      onPress={async () => {
        if (await onResend()) {
          setSentAt(Date.now());
        }
      }}
    >
      <Button.Label>
        {left > 0 ? `Resend in ${left}s` : "Resend code"}
      </Button.Label>
    </Button>
  );
};

const CodeStep = ({
  email,
  notice,
  onBack,
}: SentTo & { onBack: () => void }) => {
  const [refusal, setRefusal] = useState(notice);
  const input = useRef<InputOTPRef>(null);
  // Android's Back would leave the app: this step is not a screen of its own.
  const goBack = useEffectEvent(onBack);
  useEffect(() => {
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      goBack();
      return true;
    });
    return () => back.remove();
  }, []);
  const form = useForm({
    defaultValues: { code: "" },
    validators: { onSubmit: checkCode },
    onSubmit: async ({ value }) => {
      // A session that expired on this phone may have been someone else's.
      await clearQueryCache();
      const { error } = await authClient.signIn.emailOtp({
        email,
        otp: value.code,
      });
      if (error) {
        setRefusal(
          error.code === "TOO_MANY_ATTEMPTS"
            ? "Too many tries. Resend the code."
            : "That code doesn't match. Check the latest email, or resend it."
        );
        input.current?.clear();
        return;
      }
      // The field leaves with the screen. Android's keyboard would keep listening for it, and take
      // every press of Back from then on.
      Keyboard.dismiss();
    },
  });

  return (
    <View className="gap-4">
      <form.Field name="code">
        {(field) => {
          const error = refusal ?? field.state.meta.errors[0];
          return (
            <TextField isInvalid={Boolean(error)}>
              <Label>Code</Label>
              <InputOTP
                ref={input}
                maxLength={CODE_LENGTH}
                inputMode="numeric"
                pasteTransformer={digitsOf}
                textInputProps={CODE_INPUT}
                value={field.state.value}
                onChange={(value) => {
                  // A wrong code is cleared, and the reason must outlive it.
                  if (value) {
                    setRefusal(null);
                  }
                  field.handleChange(value);
                }}
                onComplete={() => {
                  form.handleSubmit();
                }}
              >
                <InputOTP.Group className="w-full">
                  {SLOTS.map((index) => (
                    <InputOTP.Slot
                      key={index}
                      index={index}
                      className="flex-1"
                    />
                  ))}
                </InputOTP.Group>
              </InputOTP>
              <Description>
                Sent to{" "}
                <Text className="text-foreground font-medium">{email}</Text>. It
                expires in 10 minutes.{" "}
                <Text
                  accessibilityRole="link"
                  className="text-foreground underline"
                  onPress={onBack}
                >
                  Change email
                </Text>
              </Description>
              <FieldError>{error}</FieldError>
            </TextField>
          );
        }}
      </form.Field>
      <View className="flex-row gap-3">
        <ResendButton
          onResend={async () => {
            const sent = await sendCode(email);
            setRefusal(sent.refusal);
            return !sent.refusal;
          }}
        />
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <Button
              size="lg"
              className="flex-1"
              isDisabled={isSubmitting}
              onPress={() => {
                form.handleSubmit();
              }}
            >
              {isSubmitting ? "Signing in…" : "Sign in"}
            </Button>
          )}
        </form.Subscribe>
      </View>
    </View>
  );
};

const SocialButtons = () => {
  const [pending, setPending] = useState<SocialProvider | null>(null);
  const [refusal, setRefusal] = useState<string | null>(null);
  return (
    <View className="gap-3">
      {SOCIAL_PROVIDERS.map((provider) => (
        <Button
          key={provider}
          size="lg"
          variant="secondary"
          isDisabled={pending !== null}
          accessibilityLabel={`Continue with ${SOCIAL_NAME[provider]}`}
          onPress={async () => {
            setPending(provider);
            setRefusal(null);
            setRefusal(await signInWith(provider));
            setPending(null);
          }}
        >
          <SocialLogo provider={provider} />
          <Button.Label>
            {pending === provider
              ? "Signing in…"
              : `Continue with ${SOCIAL_NAME[provider]}`}
          </Button.Label>
        </Button>
      ))}
      {refusal ? (
        <Text
          accessibilityRole="alert"
          className="text-danger text-sm font-normal"
        >
          {refusal}
        </Text>
      ) : null}
      <View className="flex-row items-center gap-3 pt-1">
        <View className="bg-border h-px flex-1" />
        <Text className="text-muted text-sm font-normal">
          or with your email
        </Text>
        <View className="bg-border h-px flex-1" />
      </View>
    </View>
  );
};

const openPage = (page: "terms" | "privacy") => {
  WebBrowser.openBrowserAsync(`${API_URL}/${page}`);
};

const SignInScreen = () => {
  const [sentTo, setSentTo] = useState<SentTo | null>(null);
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAwareScrollView
      className="bg-background"
      contentContainerClassName="px-safe"
      contentContainerStyle={{ paddingTop: insets.top + 56 }}
      bottomOffset={24}
      keyboardShouldPersistTaps="handled"
    >
      <View className="w-full max-w-md gap-8 self-center px-6 pb-8">
        <Wordmark height={26} />
        {sentTo ? (
          <CodeStep {...sentTo} onBack={() => setSentTo(null)} />
        ) : (
          <>
            <View className="gap-5">
              <SocialButtons />
              <EmailStep onSent={setSentTo} />
            </View>
            <Text className="text-muted text-sm leading-5 font-normal">
              By signing in, you accept the{" "}
              <Text
                accessibilityRole="link"
                className="underline"
                onPress={() => openPage("terms")}
              >
                terms
              </Text>
              . The{" "}
              <Text
                accessibilityRole="link"
                className="underline"
                onPress={() => openPage("privacy")}
              >
                privacy page
              </Text>{" "}
              says what is stored.
            </Text>
          </>
        )}
      </View>
    </KeyboardAwareScrollView>
  );
};

export default SignInScreen;
