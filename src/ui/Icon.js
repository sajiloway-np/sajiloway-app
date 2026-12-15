import React, { memo } from 'react';
import { SvgXml } from 'react-native-svg';
import { ICONS } from '../iconData';
import { C } from '../theme';

/** <Icon name="home" size={22} color="#141414" fill={false} /> – names from the website's icon library. */
function Icon({ name, size = 22, color = C.k, width = 1.6, fill, style }) {
  const body = ICONS[name] || ICONS.grid;
  const xml =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="' + (fill ? color : 'none') + '" stroke="' + color +
    '" stroke-width="' + width + '" stroke-linecap="round" stroke-linejoin="round">' + body.replace(/currentColor/g, color) + '</svg>';
  return <SvgXml xml={xml} width={size} height={size} style={style} />;
}

export default memo(Icon);
