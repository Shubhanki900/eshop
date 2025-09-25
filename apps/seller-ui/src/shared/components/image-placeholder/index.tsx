import React from 'react';
import { X, WandSparkles, Pencil } from 'lucide-react';

const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

const ImagePlaceHolder = ({
  size,
  small,
  onImageChange,
  onRemove,
  defaultImage = null,
  pictureUplaodingLoader,
  index,
  setSelectedImage,
  setOpenImageModal,
  images
}: {
  size: string;
  small?: boolean;
  pictureUplaodingLoader: boolean;
  onImageChange: (file: File | null, index: number) => void;
  onRemove?: (index: number) => void;
  defaultImage?: string | null;
  setSelectedImage: (e: string) => void;
  index?: any;
  images: any;
  setOpenImageModal: (openImageModal: boolean) => void;
}) => {
  const [imagePreview, setImagePreview] = React.useState<string | null>(defaultImage);

  const currentImage = images && images[index] ? images[index] : null;
  const displayImage = currentImage?.file_url || imagePreview;

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (!allowedTypes.includes(file.type)) {
        alert('Only JPG, PNG, and WEBP images are supported for enhancement.');
        return;
      }
      setImagePreview(URL.createObjectURL(file));
      onImageChange(file, index!);
    }
  };

  const handleEnhanceClick = () => {
    if (currentImage?.file_url) {
      setOpenImageModal(true);
      setSelectedImage(currentImage.file_url);
    }
  };

  return (
    <div
      className={`relative ${
        small ? "h-[180px]" : "h-[450px]"
      } w-full cursor-pointer bg-[#1e1e1e] border border-gray-600 rounded-lg flex flex-col items-center justify-center`}
    >
      <input
        type="file"
        accept="image/*"
        className="hidden"
        id={`image-upload-${index}`}
        onChange={handleFileChange}
      />

      {displayImage ? (
        <>
          <button
            type="button"
            disabled={pictureUplaodingLoader}
            onClick={() => onRemove?.(index!)}
            className="absolute top-3 right-3 p-2 !rounded bg-red-600 shadow-lg z-10"
          >
            <X size={16} />
          </button>
          {currentImage?.file_url && (
            <button
              type="button"
              disabled={pictureUplaodingLoader}
              className="absolute top-3 right-[70px] p-2 !rounded bg-blue-500 shadow-lg z-10"
              onClick={handleEnhanceClick}
            >
              <WandSparkles size={16} />
            </button>
          )}
        </>
      ) : (
        <label
          htmlFor={`image-upload-${index}`}
          className="absolute top-3 right-3 p-2 !rounded bg-slate-700 shadow-lg cursor-pointer z-10"
        >
          <Pencil size={16} />
        </label>
      )}

      {displayImage ? (
        <img
          width={400}
          height={300}
          src={displayImage}
          alt="uploaded"
          className="w-full h-full object-cover rounded-lg"
        />
      ) : (
        <>
          <p
            className={`text-gray-400 ${
              small ? "text-xl" : "text-4xl"
            } font-semibold`}
          >
            {size}
          </p>
          <p
            className={`text-gray-500 ${
              small ? "text-sm" : "text-lg"
            } pt-2 text-center`}
          >
            Please choose an image <br />
            according to the expected ratio
          </p>
        </>
      )}
    </div>
  );
};

export default ImagePlaceHolder;
