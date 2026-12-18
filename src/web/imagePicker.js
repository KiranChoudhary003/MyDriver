// react-native-image-picker for the web: opens the phone's camera / photo picker
// through a file <input>. Photos are shrunk to the maxWidth / maxHeight / quality the
// screen asks for, like on the phone, so uploads stay small.

// Picked files by their blob: uri, so the upload code can send the real file
// (see installFormDataFiles in polyfills.js).
export const pickedFiles = new Map();

const shrink = async (file, { maxWidth, maxHeight, quality = 0.8 } = {}) => {
  if (!file.type.startsWith('image/') || (!maxWidth && !maxHeight) || typeof createImageBitmap !== 'function') {
    return { file };
  }
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, (maxWidth || Infinity) / bitmap.width, (maxHeight || Infinity) / bitmap.height);
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d').drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    if (!blob || blob.size >= file.size) return { file, width, height };
    const name = file.name.replace(/\.[^.]+$/, '') + '.jpg';
    return { file: new File([blob], name, { type: 'image/jpeg' }), width, height };
  } catch (e) {
    return { file };
  }
};

const pick = (options = {}, camera) =>
  new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = options.mediaType === 'video' ? 'video/*' : options.mediaType === 'mixed' ? 'image/*,video/*' : 'image/*';
    if (camera) input.capture = 'environment';
    input.style.display = 'none';
    let finished = false;
    const finish = (result) => {
      if (finished) return;
      finished = true;
      input.remove();
      resolve(result);
    };
    input.addEventListener('change', async () => {
      const original = input.files && input.files[0];
      if (!original) return finish({ didCancel: true });
      const { file, width, height } = await shrink(original, options);
      const uri = URL.createObjectURL(file);
      pickedFiles.set(uri, file);
      finish({ assets: [{ uri, fileName: file.name, type: file.type || 'image/jpeg', fileSize: file.size, width, height }] });
    });
    input.addEventListener('cancel', () => finish({ didCancel: true }));
    document.body.appendChild(input);
    input.click();
  });

const withCallback = (promise, callback) =>
  promise.then((result) => {
    if (typeof callback === 'function') callback(result);
    return result;
  });

export const launchCamera = (options, callback) => withCallback(pick(options, true), callback);
export const launchImageLibrary = (options, callback) => withCallback(pick(options, false), callback);
