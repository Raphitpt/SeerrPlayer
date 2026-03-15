import ButtonWithDropdown from '@app/components/Common/ButtonWithDropdown';
import ThemedText from '@app/components/Common/ThemedText';
import { Linking } from 'react-native';

interface PlayButtonProps {
  links: PlayButtonLink[];
}

export interface PlayButtonLink {
  text: string;
  url: string;
  svg: React.ReactNode;
  /**
   * Optional custom press handler. When provided, the button fires this
   * callback instead of opening `url` directly. Useful for async flows
   * such as Jellyfin deep-link resolution.
   */
  onPress?: () => void;
}

const PlayButton = ({ links }: PlayButtonProps) => {
  if (!links || !links.length) {
    return null;
  }

  const primary = links[0];

  return (
    <ButtonWithDropdown
      as={primary.onPress ? 'button' : 'link'}
      buttonType="ghost"
      text={
        <>
          {primary.svg}
          <ThemedText>{primary.text}</ThemedText>
        </>
      }
      {...(primary.onPress
        ? { onPress: primary.onPress }
        : { href: primary.url, target: '_blank' })}
      popoverStyle={{ marginTop: 112, marginLeft: 32 }}
    >
      {links.length > 1 &&
        links.slice(1).map((link, i) => {
          return (
            <ButtonWithDropdown.Item
              key={`play-button-dropdown-item-${i}`}
              buttonType="ghost"
              onPress={() => {
                if (link.onPress) {
                  link.onPress();
                } else {
                  Linking.openURL(link.url);
                }
              }}
            >
              {link.svg}
              <ThemedText>{link.text}</ThemedText>
            </ButtonWithDropdown.Item>
          );
        })}
    </ButtonWithDropdown>
  );
};

export default PlayButton;
