#import "AppDelegate.h"

#import <React/RCTBundleURLProvider.h>
#import <React/RCTLinkingManager.h>

@implementation AppDelegate

- (BOOL)application:(UIApplication *)application didFinishLaunchingWithOptions:(NSDictionary *)launchOptions
{
  // Sodakku configurations set RNMainComponent in Sodakku/Info-Sodakku.plist.
  // Selorg's Info.plist has none, so Selorg keeps "SelorgRiderApp".
  NSString *brandComponent = [[NSBundle mainBundle] objectForInfoDictionaryKey:@"RNMainComponent"];
  self.moduleName = brandComponent.length > 0 ? brandComponent : @"SelorgRiderApp";
  self.initialProps = @{};
  return [super application:application didFinishLaunchingWithOptions:launchOptions];
}

- (NSURL *)sourceURLForBridge:(RCTBridge *)bridge
{
  return [self bundleURL];
}

- (NSURL *)bundleURL
{
#if DEBUG
  // Customer :8082, picker :8083, HSD :8084. Rider stays on :8081.
  RCTBundleURLProvider *settings = [RCTBundleURLProvider sharedSettings];
  NSString *stored = settings.jsLocation ?: @"";
  NSString *host = @"localhost";
  if (stored.length > 0) {
    host = [[stored componentsSeparatedByString:@":"] firstObject];
  } else {
    NSString *ipPath = [[NSBundle mainBundle] pathForResource:@"ip" ofType:@"txt"];
    NSString *ip = ipPath ? [[NSString stringWithContentsOfFile:ipPath encoding:NSUTF8StringEncoding error:nil]
                             stringByTrimmingCharactersInSet:[NSCharacterSet whitespaceAndNewlineCharacterSet]]
                          : nil;
    if (ip.length > 0) {
      host = ip;
    }
  }
  return [RCTBundleURLProvider jsBundleURLForBundleRoot:@"index"
                                           packagerHost:[NSString stringWithFormat:@"%@:8081", host]
                                              enableDev:YES
                                     enableMinification:NO
                                        inlineSourceMap:NO];
#else
  return [[NSBundle mainBundle] URLForResource:@"main" withExtension:@"jsbundle"];
#endif
}

// Deep-link handling for riderapp:// scheme (notification taps + universal links).
- (BOOL)application:(UIApplication *)application
            openURL:(NSURL *)url
            options:(NSDictionary<UIApplicationOpenURLOptionsKey,id> *)options
{
  return [RCTLinkingManager application:application openURL:url options:options];
}

- (BOOL)application:(UIApplication *)application
continueUserActivity:(NSUserActivity *)userActivity
  restorationHandler:(void (^)(NSArray<id<UIUserActivityRestoring>> * _Nullable))restorationHandler
{
  return [RCTLinkingManager application:application
                   continueUserActivity:userActivity
                     restorationHandler:restorationHandler];
}

@end
