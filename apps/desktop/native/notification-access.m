#import <Foundation/Foundation.h>
#import <UserNotifications/UserNotifications.h>
#include <node_api.h>

static const char *AccessName(UNAuthorizationStatus status) {
  switch (status) {
  case UNAuthorizationStatusNotDetermined:
    return "default";
  case UNAuthorizationStatusDenied:
    return "denied";
  default:
    return "granted";
  }
}

// Returns "granted", "denied", "default" (never answered), or null when macOS doesn't reply in time.
static napi_value GetNotificationAccess(napi_env env, napi_callback_info info) {
  __block const char *access = NULL;
  dispatch_semaphore_t answered = dispatch_semaphore_create(0);
  [UNUserNotificationCenter.currentNotificationCenter
      getNotificationSettingsWithCompletionHandler:^(
          UNNotificationSettings *settings) {
        access = AccessName(settings.authorizationStatus);
        dispatch_semaphore_signal(answered);
      }];
  // The answer comes on a queue of its own, so waiting here can't block it.
  long timedOut = dispatch_semaphore_wait(
      answered, dispatch_time(DISPATCH_TIME_NOW, NSEC_PER_SEC));

  napi_value result;
  if (timedOut) {
    napi_get_null(env, &result);
  } else {
    napi_create_string_utf8(env, access, NAPI_AUTO_LENGTH, &result);
  }
  return result;
}

NAPI_MODULE_INIT() {
  napi_value getNotificationAccess;
  napi_create_function(env, "getNotificationAccess", NAPI_AUTO_LENGTH,
                       GetNotificationAccess, NULL, &getNotificationAccess);
  napi_set_named_property(env, exports, "getNotificationAccess",
                          getNotificationAccess);
  return exports;
}
