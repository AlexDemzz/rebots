import { useForm } from "@tanstack/react-form";
import * as WebBrowser from "expo-web-browser";
import { Description } from "heroui-native/description";
import { FieldError } from "heroui-native/field-error";
import { Input } from "heroui-native/input";
import { InputOTP } from "heroui-native/input-otp";
import { Label } from "heroui-native/label";
import { TextField } from "heroui-native/text-field";
import { useState } from "react";
import { Text, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Wordmark } from "@/components/ui/wordmark";
import { authClient } from "@/lib/auth-client";
import { API_URL } from "@/lib/env";
import { clearQueryCache } from "@/lib/query-client";
import { useNow } from "@/lib/use-now";

const CODE_LENGTH = 6;
const SLOTS = Array.from({ length: CODE_LENGTH }, (_, index) => index);
const RESEND_AFTER_SECONDS = 30;

const emailSchema = z.object({
  email: z.email("Enter the email you want codes sent to"),
});

const codeSchema = z.object({
  code: z
    .string()
    .regex(/^\d{6}$/u, `Enter the ${CODE_LENGTH} digits from the email`),
});

const sendCode = async (email: string) => {
  const { error } = await authClient.emailOtp.sendVerificationOtp({
    email,
    type: "sign-in",
  });
  return error
    ? (error.message ?? "Unable to send the code. Try again.")
    : null;
};

const EmailStep = ({ onSent }: { onSent: (email: string) => void }) => {
  const [refusal, setRefusal] = useState<string | null>(null);
  const form = useForm({
    defaultValues: { email: "" },
    validators: { onSubmit: emailSchema },
    onSubmit: async ({ value }) => {
      const email = value.email.trim().toLowerCase();
      const error = await sendCode(email);
      setRefusal(error);
      if (!error) {
        onSent(email);
      }
    },
  });

  return (
    <View className="gap-4">
      <form.Field name="email">
        {(field) => {
          const error = refusal ?? field.state.meta.errors[0]?.message;
          return (
            <TextField isInvalid={Boolean(error)}>
              <Label>Email</Label>
              <Input
                autoFocus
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
              <Description hideOnInvalid>
                We email you a 6-digit code. No password to remember.
              </Description>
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
      variant="ghost"
      size="sm"
      isDisabled={left > 0}
      onPress={async () => {
        if (await onResend()) {
          setSentAt(Date.now());
        }
      }}
    >
      {left > 0 ? `Send again in ${left}s` : "Send a new code"}
    </Button>
  );
};

const CodeStep = ({ email, onBack }: { email: string; onBack: () => void }) => {
  const [refusal, setRefusal] = useState<string | null>(null);
  const form = useForm({
    defaultValues: { code: "" },
    validators: { onSubmit: codeSchema },
    onSubmit: async ({ value, formApi }) => {
      // A session that expired on this phone may have been someone else's.
      await clearQueryCache();
      const { error } = await authClient.signIn.emailOtp({
        email,
        otp: value.code,
      });
      if (error) {
        setRefusal(
          error.code === "TOO_MANY_ATTEMPTS"
            ? "Too many tries. Send a new code."
            : "That code doesn't match. Check the latest email, or send a new code."
        );
        formApi.setFieldValue("code", "");
      }
    },
  });

  return (
    <View className="gap-4">
      <form.Field name="code">
        {(field) => {
          const error = refusal ?? field.state.meta.errors[0]?.message;
          return (
            <TextField isInvalid={Boolean(error)}>
              <Label>Code</Label>
              <InputOTP
                maxLength={CODE_LENGTH}
                inputMode="numeric"
                textInputProps={{
                  autoFocus: true,
                  autoComplete: "one-time-code",
                  textContentType: "oneTimeCode",
                }}
                value={field.state.value}
                onChange={(value) => {
                  setRefusal(null);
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
              <Description hideOnInvalid>
                Sent to {email}. It expires in 10 minutes.
              </Description>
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
            {isSubmitting ? "Signing in…" : "Sign in"}
          </Button>
        )}
      </form.Subscribe>
      <View className="flex-row justify-between">
        <Button variant="ghost" size="sm" onPress={onBack}>
          Use another email
        </Button>
        <ResendButton
          onResend={async () => {
            const error = await sendCode(email);
            setRefusal(error);
            return !error;
          }}
        />
      </View>
    </View>
  );
};

const openPage = (page: "terms" | "privacy") => {
  WebBrowser.openBrowserAsync(`${API_URL}/${page}`);
};

const SignInScreen = () => {
  const [email, setEmail] = useState<string | null>(null);
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAwareScrollView
      className="bg-background"
      contentContainerClassName="w-full max-w-md self-center gap-8 px-6 pb-8"
      contentContainerStyle={{ paddingTop: insets.top + 72 }}
      bottomOffset={24}
      keyboardShouldPersistTaps="handled"
    >
      <Wordmark height={26} />
      {email ? (
        <CodeStep email={email} onBack={() => setEmail(null)} />
      ) : (
        <>
          <EmailStep onSent={setEmail} />
          <Text className="text-muted text-sm leading-5">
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
    </KeyboardAwareScrollView>
  );
};

export default SignInScreen;
