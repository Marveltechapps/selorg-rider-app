#!/bin/sh
# Sodakku Rider configurations only. Selorg (Debug / Release) exits here unchanged.
set -e
case "$CONFIGURATION" in
  *Sodakku*) ;;
  *) exit 0 ;;
esac

SRC="${SRCROOT}/Sodakku/GoogleService-Info.plist"
DEST_DIR="${BUILT_PRODUCTS_DIR}/${UNLOCALIZED_RESOURCES_FOLDER_PATH}"
DEST="${DEST_DIR}/GoogleService-Info.plist"
fail() { echo "error: $1" >&2; exit 1; }

[ -f "$SRC" ] || fail "Sodakku Rider needs ios/Sodakku/GoogleService-Info.plist from the Sodakku Firebase project."
BUNDLE=$(/usr/libexec/PlistBuddy -c "Print :BUNDLE_ID" "$SRC")
[ "$BUNDLE" = "$PRODUCT_BUNDLE_IDENTIFIER" ] || fail "Sodakku GoogleService-Info.plist BUNDLE_ID ($BUNDLE) is not $PRODUCT_BUNDLE_IDENTIFIER."
PROJECT=$(/usr/libexec/PlistBuddy -c "Print :PROJECT_ID" "$SRC")
SELORG_PLIST="${SRCROOT}/SelorgRiderApp/GoogleService-Info.plist"
if [ -f "$SELORG_PLIST" ]; then
  SELORG_PROJECT=$(/usr/libexec/PlistBuddy -c "Print :PROJECT_ID" "$SELORG_PLIST" 2>/dev/null || true)
  if [ -n "$SELORG_PROJECT" ] && [ "$PROJECT" = "$SELORG_PROJECT" ]; then
    fail "Sodakku GoogleService-Info.plist belongs to the Selorg Firebase project."
  fi
fi
case "$PROJECT" in
  selorg*) fail "Sodakku GoogleService-Info.plist PROJECT_ID ($PROJECT) is a Selorg Firebase project." ;;
esac
case "$CONFIGURATION" in
  Release*)
    if grep -q "SODAKKU_PLACEHOLDER" "$SRC"; then
      fail "ios/Sodakku/GoogleService-Info.plist is still the placeholder. Add the real Sodakku Firebase file before a Release-Sodakku build."
    fi
    ;;
esac

mkdir -p "$DEST_DIR"
cp "$SRC" "$DEST"
