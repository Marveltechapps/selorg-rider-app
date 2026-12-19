#import "AppDelegate.h"

#import <React/RCTBundleURLProvider.h>
#import <React/RCTLinkingManager.h>

@implementation AppDelegate

- (BOOL)application:(UIApplication *)application didFinishLaunchingWithOptions:(NSDictionary *)launchOptions
{
  self.moduleName = @"SelorgRiderApp";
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

@implementation SceneDelegate

- (void)scene:(UIScene *)scene
    willConnectToSession:(UISceneSession *)session
                 options:(UISceneConnectionOptions *)connectionOptions
{
  if (![scene isKindOfClass:[UIWindowScene class]]) {
    return;
  }
  AppDelegate *app = (AppDelegate *)UIApplication.sharedApplication.delegate;
  UIViewController *root = app.window.rootViewController;
  if (root != nil) {
    // RCTAppDelegate made a window with no scene; move its content into this scene.
    app.window.rootViewController = nil;
    app.window.hidden = YES;

    UIWindow *window = [[UIWindow alloc] initWithWindowScene:(UIWindowScene *)scene];
    window.rootViewController = root;
    self.window = window;
    app.window = window;
    [window makeKeyAndVisible];
  }

  // A link or universal link that launched the app arrives here, not in launchOptions.
  [self scene:scene openURLContexts:connectionOptions.URLContexts];
  for (NSUserActivity *activity in connectionOptions.userActivities) {
    [self scene:scene continueUserActivity:activity];
  }
}

- (void)scene:(UIScene *)scene openURLContexts:(NSSet<UIOpenURLContext *> *)URLContexts
{
  for (UIOpenURLContext *context in URLContexts) {
    [RCTLinkingManager application:UIApplication.sharedApplication openURL:context.URL options:@{}];
  }
}

- (void)scene:(UIScene *)scene continueUserActivity:(NSUserActivity *)userActivity
{
  [RCTLinkingManager application:UIApplication.sharedApplication
            continueUserActivity:userActivity
              restorationHandler:^(NSArray<id<UIUserActivityRestoring>> *_Nullable objects){
              }];
}

@end
