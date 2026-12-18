// Opens the map screen and hands the chosen place back to the screen that asked.
//   openMapPicker(navigation, { title, initial }, (place) => { ...place.address, place.lat, place.lng })
let pendingHandler = null;

export const openMapPicker = (navigation, params, onPick) => {
  pendingHandler = onPick;
  navigation.navigate('MapPicker', params);
};

export const deliverPick = (place) => {
  const handler = pendingHandler;
  pendingHandler = null;
  if (handler) handler(place);
};
