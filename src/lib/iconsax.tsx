/**
 * React-19-safe re-exports of the iconsax-react icons this project uses.
 *
 * iconsax-react@0.0.8 sets its default icon color via the legacy
 * `Component.defaultProps` mechanism. React 19 no longer reads
 * `defaultProps` off function/forwardRef components, so any icon used
 * without an explicit `color` prop renders with `color={undefined}` —
 * which iconsax-react passes straight through as `stroke={undefined}` /
 * `fill={undefined}`, producing an invisible icon (no stroke/fill
 * attribute at all). That is why every icon sitewide was invisible.
 *
 * Fix: wrap every icon so it always gets `color="currentColor"" unless
 * the caller passes its own `color`, restoring the behavior the
 * removed defaultProps used to provide. Import icons from here instead
 * of "iconsax-react" directly.
 */
import { forwardRef, createElement } from "react";
import * as Iconsax from "iconsax-react";
export type { Icon } from "iconsax-react";

function withDefaultColor(IconComponent: any, displayName: string) {
  const Wrapped = forwardRef<SVGSVGElement, any>(function WrappedIcon(props, ref) {
    return createElement(IconComponent, { color: "currentColor", ...props, ref });
  });
  Wrapped.displayName = displayName;
  return Wrapped;
}

export const Add = withDefaultColor(Iconsax.Add, "Add");
export const Archive = withDefaultColor(Iconsax.Archive, "Archive");
export const ArrowDown2 = withDefaultColor(Iconsax.ArrowDown2, "ArrowDown2");
export const ArrowUp2 = withDefaultColor(Iconsax.ArrowUp2, "ArrowUp2");
export const ArrowLeft = withDefaultColor(Iconsax.ArrowLeft, "ArrowLeft");
export const ArrowRight = withDefaultColor(Iconsax.ArrowRight, "ArrowRight");
export const Share = withDefaultColor(Iconsax.Share, "Share");
export const CallCalling = withDefaultColor(Iconsax.CallCalling, "CallCalling");
export const ArrowLeft2 = withDefaultColor(Iconsax.ArrowLeft2, "ArrowLeft2");
export const ArrowRight2 = withDefaultColor(Iconsax.ArrowRight2, "ArrowRight2");
export const Filter = withDefaultColor(Iconsax.Filter, "Filter");
export const Link21 = withDefaultColor(Iconsax.Link21, "Link21");
export const ArrowSwapVertical = withDefaultColor(Iconsax.ArrowSwapVertical, "ArrowSwapVertical");
export const ArrowUp = withDefaultColor(Iconsax.ArrowUp, "ArrowUp");
export const Award = withDefaultColor(Iconsax.Award, "Award");
export const Bag = withDefaultColor(Iconsax.Bag, "Bag");
export const Bag2 = withDefaultColor(Iconsax.Bag2, "Bag2");
export const BagHappy = withDefaultColor(Iconsax.BagHappy, "BagHappy");
export const Book = withDefaultColor(Iconsax.Book, "Book");
export const BookSaved = withDefaultColor(Iconsax.BookSaved, "BookSaved");
export const Box = withDefaultColor(Iconsax.Box, "Box");
export const Box1 = withDefaultColor(Iconsax.Box1, "Box1");
export const Cake = withDefaultColor(Iconsax.Cake, "Cake");
export const Call = withDefaultColor(Iconsax.Call, "Call");
export const Candle = withDefaultColor(Iconsax.Candle, "Candle");
export const Chart = withDefaultColor(Iconsax.Chart, "Chart");
export const Clock = withDefaultColor(Iconsax.Clock, "Clock");
export const CloseCircle = withDefaultColor(Iconsax.CloseCircle, "CloseCircle");
export const Coffee = withDefaultColor(Iconsax.Coffee, "Coffee");
export const ColorSwatch = withDefaultColor(Iconsax.ColorSwatch, "ColorSwatch");
export const Crown1 = withDefaultColor(Iconsax.Crown1, "Crown1");
export const Cup = withDefaultColor(Iconsax.Cup, "Cup");
export const Danger = withDefaultColor(Iconsax.Danger, "Danger");
export const Diamonds = withDefaultColor(Iconsax.Diamonds, "Diamonds");
export const DollarCircle = withDefaultColor(Iconsax.DollarCircle, "DollarCircle");
export const Drop = withDefaultColor(Iconsax.Drop, "Drop");
export const Edit2 = withDefaultColor(Iconsax.Edit2, "Edit2");
export const Export = withDefaultColor(Iconsax.Export, "Export");
export const Eye = withDefaultColor(Iconsax.Eye, "Eye");
export const EyeSlash = withDefaultColor(Iconsax.EyeSlash, "EyeSlash");
export const Flash = withDefaultColor(Iconsax.Flash, "Flash");
export const Gift = withDefaultColor(Iconsax.Gift, "Gift");
export const HambergerMenu = withDefaultColor(Iconsax.HambergerMenu, "HambergerMenu");
export const Heart = withDefaultColor(Iconsax.Heart, "Heart");
export const Home2 = withDefaultColor(Iconsax.Home2, "Home2");
export const I3Dcube = withDefaultColor(Iconsax.I3Dcube, "I3Dcube");
export const InfoCircle = withDefaultColor(Iconsax.InfoCircle, "InfoCircle");
export const Location = withDefaultColor(Iconsax.Location, "Location");
export const Lock = withDefaultColor(Iconsax.Lock, "Lock");
export const Logout = withDefaultColor(Iconsax.Logout, "Logout");
export const MagicStar = withDefaultColor(Iconsax.MagicStar, "MagicStar");
export const MenuBoard = withDefaultColor(Iconsax.MenuBoard, "MenuBoard");
export const Minus = withDefaultColor(Iconsax.Minus, "Minus");
export const Money = withDefaultColor(Iconsax.Money, "Money");
export const Moneys = withDefaultColor(Iconsax.Moneys, "Moneys");
export const Moon = withDefaultColor(Iconsax.Moon, "Moon");
export const Notification = withDefaultColor(Iconsax.Notification, "Notification");
export const Profile = withDefaultColor(Iconsax.Profile, "Profile");
export const Profile2User = withDefaultColor(Iconsax.Profile2User, "Profile2User");
export const ReceiptEdit = withDefaultColor(Iconsax.ReceiptEdit, "ReceiptEdit");
export const ReceiptText = withDefaultColor(Iconsax.ReceiptText, "ReceiptText");
export const Refresh2 = withDefaultColor(Iconsax.Refresh2, "Refresh2");
export const SearchNormal = withDefaultColor(Iconsax.SearchNormal, "SearchNormal");
export const SearchNormal1 = withDefaultColor(Iconsax.SearchNormal1, "SearchNormal1");
export const Setting2 = withDefaultColor(Iconsax.Setting2, "Setting2");
export const ShoppingBag = withDefaultColor(Iconsax.ShoppingBag, "ShoppingBag");
export const Sms = withDefaultColor(Iconsax.Sms, "Sms");
export const SmsTracking = withDefaultColor(Iconsax.SmsTracking, "SmsTracking");
export const Star1 = withDefaultColor(Iconsax.Star1, "Star1");
export const TickCircle = withDefaultColor(Iconsax.TickCircle, "TickCircle");
export const Trash = withDefaultColor(Iconsax.Trash, "Trash");
export const Truck = withDefaultColor(Iconsax.Truck, "Truck");
export const User = withDefaultColor(Iconsax.User, "User");
export const Watch = withDefaultColor(Iconsax.Watch, "Watch");
export const Headphone = withDefaultColor(Iconsax.Headphone, "Headphone");
export const ArrowCircleLeft = withDefaultColor(Iconsax.ArrowCircleLeft, "ArrowCircleLeft");
export const Wallet = withDefaultColor(Iconsax.Wallet, "Wallet");
export const Wallet2 = withDefaultColor(Iconsax.Wallet2, "Wallet2");
export const Card = withDefaultColor(Iconsax.Card, "Card");
export const Copy = withDefaultColor(Iconsax.Copy, "Copy");
export const Home = withDefaultColor(Iconsax.Home, "Home");
export const Building = withDefaultColor(Iconsax.Building, "Building");
export const Briefcase = withDefaultColor(Iconsax.Briefcase, "Briefcase");
export const MessageText = withDefaultColor(Iconsax.MessageText, "MessageText");
export const ShieldTick = withDefaultColor(Iconsax.ShieldTick, "ShieldTick");
export const HappyEmoji = withDefaultColor(Iconsax.Happyemoji, "Happyemoji");
export const Star = withDefaultColor(Iconsax.Star, "Star");
export const ShoppingCart = withDefaultColor(Iconsax.ShoppingCart, "ShoppingCart");
export const Shop = withDefaultColor(Iconsax.Shop, "Shop");
export const Calendar = withDefaultColor(Iconsax.Calendar, "Calendar");
export const DocumentUpload = withDefaultColor(Iconsax.DocumentUpload, "DocumentUpload");
export const Tag = withDefaultColor(Iconsax.Tag, "Tag");
export const Global = withDefaultColor(Iconsax.Global, "Global");
export const DocumentText = withDefaultColor(Iconsax.DocumentText, "DocumentText");
export const Verify = withDefaultColor(Iconsax.Verify, "Verify");
export const Medal = withDefaultColor(Iconsax.Medal, "Medal");
export const Teacher = withDefaultColor(Iconsax.Teacher, "Teacher");
export const Edit = withDefaultColor(Iconsax.Edit, "Edit");
export const Image = withDefaultColor(Iconsax.Image, "Image");
export const Microphone2 = withDefaultColor(Iconsax.Microphone2, "Microphone2");
export const DocumentDownload = withDefaultColor(Iconsax.DocumentDownload, "DocumentDownload");
export const QuoteUp = withDefaultColor(Iconsax.QuoteUp, "QuoteUp");
export const Send = withDefaultColor(Iconsax.Send, "Send");
export const More = withDefaultColor(Iconsax.More, "More");
export const Printer = withDefaultColor(Iconsax.Printer, "Printer");
export const Play = withDefaultColor(Iconsax.Play, "Play");
export const Bank = withDefaultColor(Iconsax.Bank, "Bank");
export const MoneyRecive = withDefaultColor(Iconsax.MoneyRecive, "MoneyRecive");
export const MoneySend = withDefaultColor(Iconsax.MoneySend, "MoneySend");
export const EmptyWallet = withDefaultColor(Iconsax.EmptyWallet, "EmptyWallet");
export const TrendUp = withDefaultColor(Iconsax.TrendUp, "TrendUp");
export const TrendDown = withDefaultColor(Iconsax.TrendDown, "TrendDown");
export const PercentageCircle = withDefaultColor(Iconsax.PercentageCircle, "PercentageCircle");
export const Receipt21 = withDefaultColor(Iconsax.Receipt21, "Receipt21");
export const Graph = withDefaultColor(Iconsax.Graph, "Graph");
export const Box2 = withDefaultColor(Iconsax.Box2, "Box2");
export const ArchiveBook = withDefaultColor(Iconsax.ArchiveBook, "ArchiveBook");
export const Building4 = withDefaultColor(Iconsax.Building4, "Building4");
export const Calculator = withDefaultColor(Iconsax.Calculator, "Calculator");
export const Note = withDefaultColor(Iconsax.Note, "Note");
