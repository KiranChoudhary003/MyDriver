import { pickedFiles } from './imagePicker';

// On the phone, a file goes into FormData as { uri, name, type }. The browser needs the
// real File, so swap it in when the uri is one the image picker handed out.
const append = FormData.prototype.append;
FormData.prototype.append = function (name, value, fileName) {
  if (value && typeof value === 'object' && !(value instanceof Blob) && typeof value.uri === 'string') {
    const file = pickedFiles.get(value.uri);
    if (file) return append.call(this, name, file, value.name || file.name);
  }
  return fileName === undefined ? append.call(this, name, value) : append.call(this, name, value, fileName);
};
