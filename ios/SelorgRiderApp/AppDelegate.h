#import <RCTAppDelegate.h>
#import <UIKit/UIKit.h>

@interface AppDelegate : RCTAppDelegate

@end

/// Required by the iOS 27 SDK: apps must use the UIKit scene life cycle.
/// Hosts the root view controller that RCTAppDelegate builds at launch,
/// and forwards deep links that iOS now delivers to the scene.
@interface SceneDelegate : UIResponder <UIWindowSceneDelegate>

@property (nonatomic, strong, nullable) UIWindow *window;

@end
