import React from "react";

const AccountsIcon = ({ fill }: { fill: string }) => {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="nextui-c-PJLV nextui-c-PJLV-ibxboXQ-css"
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M3 5V19C3 20.1 3.89 21 5 21H19C20.1 21 21 20.1 21 19V5C21 3.89 20.1 3 19 3H5C3.89 3 3 3.89 3 5ZM12 6C13.1 6 14 6.9 14 8C14 9.1 13.1 10 12 10C10.9 10 10 9.1 10 8C10 6.9 10.9 6 12 6ZM18 18H6V16.5C6 14.01 8.69 12 12 12C15.31 12 18 14.01 18 16.5V18Z"
        fill={fill}
        className="nextui-c-PJLV"
      />
    </svg>
  );
};

export default AccountsIcon;