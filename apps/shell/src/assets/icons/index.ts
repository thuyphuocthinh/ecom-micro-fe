import { GoogleIcon } from "./google.tsx";
import { FacebookIcon } from "./facebook.tsx";
import { SearchIcon } from "./search.tsx";
import { CartIcon } from "./cart.tsx";
import { OrdersIcon } from "./orders.tsx";
import { UserIcon } from "./user.tsx";
import { AddressesIcon } from "./addresses.tsx";
import { LogoutIcon } from "./logout.tsx";
import { LockIcon } from "./lock.tsx";
import { CheckIcon } from "./check.tsx";
import { DeviceIcon } from "./device.tsx";
import { CameraIcon } from "./camera.tsx";
import { PlusIcon } from "./plus.tsx";
import { ChevronDownIcon } from "./chevron-down.tsx";
import { ClockIcon } from "./clock.tsx";
import { TruckIcon } from "./truck.tsx";
import { HomeIcon } from "./home.tsx";
import { PackageIcon } from "./package.tsx";
import { MapPinIcon } from "./map-pin.tsx";
import { CreditCardIcon } from "./credit-card.tsx";
import { XCircleIcon } from "./x-circle.tsx";
import { HeadphonesIcon } from "./headphones.tsx";
import { BellIcon } from "./bell.tsx";
import { TagIcon } from "./tag.tsx";
import { LaptopIcon } from "./laptop.tsx";
import { MobileIcon } from "./mobile.tsx";
import { TabletIcon } from "./tablet.tsx";

export const icons = {
  google: GoogleIcon,
  facebook: FacebookIcon,
  search: SearchIcon,
  cart: CartIcon,
  orders: OrdersIcon,
  user: UserIcon,
  addresses: AddressesIcon,
  logout: LogoutIcon,
  lock: LockIcon,
  check: CheckIcon,
  device: DeviceIcon,
  camera: CameraIcon,
  plus: PlusIcon,
  "chevron-down": ChevronDownIcon,
  clock: ClockIcon,
  truck: TruckIcon,
  home: HomeIcon,
  package: PackageIcon,
  "map-pin": MapPinIcon,
  "credit-card": CreditCardIcon,
  "x-circle": XCircleIcon,
  headphones: HeadphonesIcon,
  bell: BellIcon,
  tag: TagIcon,
  laptop: LaptopIcon,
  mobile: MobileIcon,
  tablet: TabletIcon,
} as const;

export type IconName = keyof typeof icons;

export {
  GoogleIcon,
  FacebookIcon,
  SearchIcon,
  CartIcon,
  OrdersIcon,
  UserIcon,
  AddressesIcon,
  LogoutIcon,
  LockIcon,
  CheckIcon,
  DeviceIcon,
  CameraIcon,
  PlusIcon,
  ChevronDownIcon,
  ClockIcon,
  TruckIcon,
  HomeIcon,
  PackageIcon,
  MapPinIcon,
  CreditCardIcon,
  XCircleIcon,
  HeadphonesIcon,
  BellIcon,
  TagIcon,
  LaptopIcon,
  MobileIcon,
  TabletIcon,
};
