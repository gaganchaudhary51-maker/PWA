import React, { useEffect, useState } from 'react';
import { CartItem, PatientDetails, TestPackage } from '../types/diagnostic';
import {
  LoyaltyState,
  REDEEM_POINTS_BLOCK,
  REDEEM_RUPEE_VALUE,
  calculateCartPoints,
} from '../services/loyaltyEngine';
import {
  X,
  Trash2,
  Tag,
  Check,
  ShieldCheck,
  ChevronRight,
  CheckCircle2,
  Activity,
  Award,
  Lock,
} from 'lucide-react';

interface BookingCartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  onRemoveFromCart: (packageId: string) => void;
  onClearCart: () => void;
  loyalty: LoyaltyState;
  preappliedCouponCode?: string | null;
  onTrackBookingCrm?: (
    orderId: string,
    packages: TestPackage[],
    total: number,
    patient: PatientDetails
  ) => void;
  onCompleteBooking: (
    packages: TestPackage[],
    orderId: string,
    redeemPoints: boolean
  ) => { earnedPoints: number; redeemedPoints: number };
}

const TIME_SLOTS = [
  '6:00 AM - 7:00 AM',
  '7:00 AM - 8:00 AM',
  '8:00 AM - 9:00 AM',
  '9:00 AM - 10:00 AM',
  '10:00 AM - 11:00 AM',
  '5:00 PM - 6:00 PM',
];

const ALIGARH_LOCALITIES = [
  'Ramghat Road',
  'Kishanpur / Kishan Ganj',
  'Civil Lines',
  'Marris Road',
  'Swarn Jayanti Nagar',
];

export const BookingCartDrawer: React.FC<BookingCartDrawerProps> = ({
  isOpen,
  onClose,
  cartItems,
  onRemoveFromCart,
  onClearCart,
  loyalty,
  preappliedCouponCode,
  onTrackBookingCrm,
  onCompleteBooking,
}) => {
  const [step, setStep] = useState<'cart' | 'patient' | 'confirmation'>('cart');
  const [couponCode, setCouponCode] = useState('');
  const [appliedDiscount, setAppliedDiscount] = useState(0);
  const [couponError, setCouponError] = useState('');
  const [redeemPointsChecked, setRedeemPointsChecked] = useState(false);
  const [hipaaConsentChecked, setHipaaConsentChecked] = useState(false);
  const [bookingFormError, setBookingFormError] = useState('');
  const [confirmedOrderId, setConfirmedOrderId] = useState('#DSD-ALG-78942');
  const [lastEarnedPoints, setLastEarnedPoints] = useState(0);
  const [lastRedeemedPoints, setLastRedeemedPoints] = useState(0);

  const [patient, setPatient] = useState<PatientDetails>({
    name: 'Gagan Chaudhary',
    age: '32',
    gender: 'Male',
    phone: '',
    email: 'GaganChaudhary51@gmail.com',
    address: 'Kishanpur, Ramghat Road',
    pincode: '202001',
    city: 'Aligarh, UP',
    collectionDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    collectionTimeSlot: '7:00 AM - 8:00 AM',
  });

  const subtotal = cartItems.reduce((acc, item) => acc + item.testPackage.discountedPrice, 0);

  const applyCodeValue = (rawCode: string, currentSubtotal: number) => {
    const clean = rawCode.trim().toUpperCase();
    setCouponError('');
    if (clean === 'DSD100') {
      setAppliedDiscount(currentSubtotal > 0 ? 100 : 0);
      return true;
    }
    if (clean === 'HEART150') {
      setAppliedDiscount(currentSubtotal > 0 ? 150 : 0);
      return true;
    }
    if (clean === 'SHASTRI20') {
      setAppliedDiscount(Math.round(currentSubtotal * 0.2));
      return true;
    }
    return false;
  };

  useEffect(() => {
    if (preappliedCouponCode && isOpen) {
      const code = preappliedCouponCode.trim().toUpperCase();
      setCouponCode(code);
      applyCodeValue(code, subtotal);
    }
  }, [preappliedCouponCode, isOpen, subtotal]);

  if (!isOpen) return null;

  const cartPackages = cartItems.map((i) => i.testPackage);
  const estimatedPointsEarned = calculateCartPoints(cartPackages);
  const canRedeemPoints = loyalty.pointsBalance >= REDEEM_POINTS_BLOCK;
  const pointsDiscount = canRedeemPoints && redeemPointsChecked ? REDEEM_RUPEE_VALUE : 0;

  const collectionFee = subtotal > 399 || subtotal === 0 ? 0 : 100;
  const finalTotal = Math.max(0, subtotal + collectionFee - appliedDiscount - pointsDiscount);
  const hasECGInCart = cartItems.some((item) => item.testPackage.isECGIncluded);

  const handleApplyCoupon = () => {
    const matched = applyCodeValue(couponCode, subtotal);
    if (!matched) {
      setAppliedDiscount(0);
      setCouponError('Invalid Coupon. Try "DSD100", "HEART150", or "SHASTRI20"');
    }
  };

  const handleConfirmBooking = () => {
    setBookingFormError('');

    if (!patient.name.trim()) {
      setBookingFormError('Please enter patient full name.');
      return;
    }
    const cleanPhone = patient.phone.replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      setBookingFormError('Please enter a valid 10-digit Aligarh contact number for sample pickup.');
      return;
    }
    if (!patient.address.trim()) {
      setBookingFormError('Please enter your Aligarh home collection address.');
      return;
    }
    if (!hipaaConsentChecked) {
      setBookingFormError('Please confirm HIPAA Diagnostic Privacy & Sample Consent to proceed.');
      return;
    }

    const newOrderId = `#DSD-ALG-${Math.floor(70000 + Math.random() * 29999)}`;
    const rewardResult = onCompleteBooking(
      cartPackages,
      newOrderId,
      canRedeemPoints && redeemPointsChecked
    );
    onTrackBookingCrm?.(newOrderId, cartPackages, finalTotal, patient);
    setConfirmedOrderId(newOrderId);
    setLastEarnedPoints(rewardResult.earnedPoints);
    setLastRedeemedPoints(rewardResult.redeemedPoints);
    setStep('confirmation');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs transition-opacity">
      <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col justify-between overflow-hidden">
        {/* Header */}
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between shrink-0">
          <div>
            <h3 className="text-lg font-bold">
              {step === 'cart'
                ? 'Your Diagnostic Cart'
                : step === 'patient'
                ? 'Aligarh Home Collection'
                : 'Booking Confirmed'}
            </h3>
            <p className="text-[11px] text-slate-400">
              Dr. Shastri Diagnostics · Ramghat Road, Aligarh
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center"
            aria-label="Close booking drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 overflow-y-auto flex-1 space-y-5">
          {step === 'cart' && (
            <>
              {cartItems.length === 0 ? (
                <div className="text-center py-12 text-slate-400 space-y-3">
                  <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-300">
                    <X className="w-8 h-8" />
                  </div>
                  <div className="text-sm font-bold text-slate-700">Your Booking Cart is Empty</div>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto">
                    Browse our 3D diagnostic packages or 12-Lead Portable ECG services to schedule home collection in Aligarh.
                  </p>
                </div>
              ) : (
                <>
                  {hasECGInCart && (
                    <div className="p-3 rounded-xl bg-slate-900 text-white text-xs flex items-start gap-2.5">
                      <Activity className="w-4 h-4 text-orange-400 shrink-0 mt-0.5" />
                      <span>
                        <strong>12-Lead Portable ECG Included:</strong> A cardiac-trained technician will bring a digital 12-lead ECG unit along with sterile blood vacutainers.
                      </span>
                    </div>
                  )}

                  {/* Cart Items List */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                      <span>Selected Tests ({cartItems.length})</span>
                      <button
                        type="button"
                        onClick={onClearCart}
                        className="text-red-600 hover:underline"
                      >
                        Clear All
                      </button>
                    </div>

                    {cartItems.map((item) => (
                      <div
                        key={item.packageId}
                        className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-start justify-between gap-3"
                      >
                        <div>
                          <div className="font-bold text-xs text-slate-900">
                            {item.testPackage.title}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {item.testPackage.parametersCount} Parameters · {item.testPackage.reportTAT} · {item.testPackage.sampleType}
                          </div>
                          <div className="text-xs font-extrabold text-slate-900 font-mono tabular-nums mt-1">
                            ₹{item.testPackage.discountedPrice.toLocaleString('en-IN')}
                            <span className="text-[10px] line-through text-slate-400 ml-1">
                              ₹{item.testPackage.originalPrice.toLocaleString('en-IN')}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => onRemoveFromCart(item.packageId)}
                          className="text-slate-400 hover:text-red-600 p-1"
                          aria-label="Remove item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Coupon Section */}
                  <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                    <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5 text-orange-600" />
                      <span>Apply Discount Coupon</span>
                    </label>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponCode}
                        onChange={(e) => setCouponCode(e.target.value)}
                        placeholder="Try DSD100, HEART150, SHASTRI20"
                        className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono uppercase focus:ring-2 focus:ring-orange-500 bg-white"
                      />
                      <button
                        type="button"
                        onClick={handleApplyCoupon}
                        className="px-4 py-2 rounded-lg bg-[#0F3D6E] text-white text-xs font-bold hover:bg-[#0B2D52]"
                      >
                        Apply
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[10px]">
                      {(['DSD100', 'HEART150', 'SHASTRI20'] as const).map((code) => (
                        <button
                          key={code}
                          type="button"
                          onClick={() => {
                            setCouponCode(code);
                            applyCodeValue(code, subtotal);
                          }}
                          className="px-2 py-0.5 rounded border border-slate-300 bg-white hover:border-[#0F3D6E] font-mono font-bold text-slate-700"
                        >
                          {code}
                        </button>
                      ))}
                    </div>

                    {appliedDiscount > 0 && (
                      <div className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" />
                        <span>Discount Applied: -₹{appliedDiscount}</span>
                      </div>
                    )}
                    {couponError && (
                      <div className="text-xs text-red-600 font-medium">{couponError}</div>
                    )}
                  </div>

                  {/* DSD Loyalty Reward Preview & Redemption */}
                  <div className="p-3.5 rounded-xl border border-orange-200 bg-orange-50/70 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-orange-950 flex items-center gap-1.5">
                        <Award className="w-4 h-4 text-orange-600 shrink-0" />
                        <span>Loyalty Points Earned</span>
                      </span>
                      <span className="font-mono font-extrabold text-emerald-700 tabular-nums">
                        +{estimatedPointsEarned} DSD Pts
                      </span>
                    </div>

                    {canRedeemPoints && (
                      <label className="flex items-center justify-between gap-2 pt-2 border-t border-orange-200/70 cursor-pointer">
                        <span className="text-orange-900 font-semibold">
                          Redeem {REDEEM_POINTS_BLOCK} pts for ₹{REDEEM_RUPEE_VALUE} off (Bal:{' '}
                          <span className="font-mono tabular-nums">{loyalty.pointsBalance}</span>)
                        </span>
                        <input
                          type="checkbox"
                          checked={redeemPointsChecked}
                          onChange={(e) => setRedeemPointsChecked(e.target.checked)}
                          className="w-4 h-4 accent-orange-600 rounded"
                        />
                      </label>
                    )}
                  </div>

                  {/* Bill Breakdown */}
                  <div className="space-y-2 pt-3 border-t border-slate-200 text-xs text-slate-600">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span className="font-mono font-bold text-slate-900 tabular-nums">
                        ₹{subtotal.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Aligarh Doorstep Collection</span>
                      <span className="font-mono font-bold text-emerald-700">
                        {collectionFee === 0 ? 'FREE' : `₹${collectionFee}`}
                      </span>
                    </div>
                    {appliedDiscount > 0 && (
                      <div className="flex justify-between text-emerald-700 font-bold">
                        <span>Coupon Savings</span>
                        <span className="font-mono tabular-nums">-₹{appliedDiscount}</span>
                      </div>
                    )}
                    {pointsDiscount > 0 && (
                      <div className="flex justify-between text-orange-700 font-bold">
                        <span>DSD Loyalty Redemption ({REDEEM_POINTS_BLOCK} pts)</span>
                        <span className="font-mono tabular-nums">-₹{pointsDiscount}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-sm font-extrabold text-slate-900 pt-2 border-t border-slate-200">
                      <span>Total Payable</span>
                      <span className="font-mono text-orange-600 tabular-nums">
                        ₹{finalTotal.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                </>
              )}
            </>
          )}

          {step === 'patient' && (
            <div className="space-y-4 text-xs">
              <div className="space-y-3">
                <div className="font-bold text-slate-900">Patient Details:</div>

                <div>
                  <label className="text-slate-600 font-medium block mb-1">Patient Full Name</label>
                  <input
                    type="text"
                    value={patient.name}
                    onChange={(e) => setPatient({ ...patient, name: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 font-semibold"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-600 font-medium block mb-1">Age</label>
                    <input
                      type="number"
                      value={patient.age}
                      onChange={(e) => setPatient({ ...patient, age: e.target.value })}
                      className="w-full p-2.5 rounded-xl border border-slate-200 font-semibold"
                    />
                  </div>
                  <div>
                    <label className="text-slate-600 font-medium block mb-1">Gender</label>
                    <select
                      value={patient.gender}
                      onChange={(e) =>
                        setPatient({
                          ...patient,
                          gender: e.target.value as 'Male' | 'Female' | 'Other',
                        })
                      }
                      className="w-full p-2.5 rounded-xl border border-slate-200 font-semibold"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-slate-600 font-medium block mb-1">
                    Aligarh Mobile Number (10 digits)
                  </label>
                  <input
                    type="tel"
                    value={patient.phone}
                    placeholder="Enter 10-digit mobile for phlebotomist ETA"
                    onChange={(e) => setPatient({ ...patient, phone: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 font-semibold font-mono"
                  />
                </div>
              </div>

              {/* Aligarh Collection Address */}
              <div className="space-y-3 pt-3 border-t border-slate-200">
                <div className="font-bold text-slate-900">Aligarh Home Collection Address:</div>

                <div className="flex flex-wrap gap-1.5">
                  {ALIGARH_LOCALITIES.map((loc) => (
                    <button
                      key={loc}
                      type="button"
                      onClick={() => setPatient({ ...patient, address: `${loc}, Aligarh` })}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-orange-50 hover:text-orange-700 text-[11px] font-semibold text-slate-700 transition-colors"
                    >
                      {loc}
                    </button>
                  ))}
                </div>

                <div>
                  <label className="text-slate-600 font-medium block mb-1">
                    House / Flat No. &amp; Street
                  </label>
                  <textarea
                    rows={2}
                    value={patient.address}
                    onChange={(e) => setPatient({ ...patient, address: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 font-semibold"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-600 font-medium block mb-1">Pincode</label>
                    <input
                      type="text"
                      value={patient.pincode}
                      onChange={(e) => setPatient({ ...patient, pincode: e.target.value })}
                      className="w-full p-2.5 rounded-xl border border-slate-200 font-semibold font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-600 font-medium block mb-1">City</label>
                    <input
                      type="text"
                      value={patient.city}
                      onChange={(e) => setPatient({ ...patient, city: e.target.value })}
                      className="w-full p-2.5 rounded-xl border border-slate-200 font-semibold"
                    />
                  </div>
                </div>
              </div>

              {/* Schedule Date & Time Slot */}
              <div className="space-y-3 pt-3 border-t border-slate-200">
                <div className="font-bold text-slate-900">Schedule Collection Slot:</div>

                <div>
                  <label className="text-slate-600 font-medium block mb-1">Collection Date</label>
                  <input
                    type="date"
                    value={patient.collectionDate}
                    onChange={(e) => setPatient({ ...patient, collectionDate: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 font-semibold"
                  />
                </div>

                <div>
                  <label className="text-slate-600 font-medium block mb-1">Time Slot</label>
                  <select
                    value={patient.collectionTimeSlot}
                    onChange={(e) => setPatient({ ...patient, collectionTimeSlot: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 font-semibold"
                  >
                    {TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* HIPAA Diagnostic Privacy & Cold-Chain Sample Consent */}
              <label className="flex items-start gap-2.5 p-3.5 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hipaaConsentChecked}
                  onChange={(e) => {
                    setHipaaConsentChecked(e.target.checked);
                    if (e.target.checked) setBookingFormError('');
                  }}
                  className="w-4 h-4 mt-0.5 accent-orange-600 rounded shrink-0"
                />
                <span className="text-[11px] text-slate-700 leading-relaxed">
                  <strong className="text-slate-900 flex items-center gap-1">
                    <Lock className="w-3 h-3 text-emerald-600" />
                    <span>HIPAA Diagnostic Privacy &amp; Sample Consent</span>
                  </strong>
                  I authorize Dr. Shastri Diagnostics (Aligarh) to collect sterile biological samples / 12-lead ECG traces under barcoded 2–8°C GLP protocols and issue my digital report privately.
                </span>
              </label>

              {bookingFormError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold">
                  {bookingFormError}
                </div>
              )}
            </div>
          )}

          {step === 'confirmation' && (
            <div className="text-center py-6 space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-md">
                <CheckCircle2 className="w-10 h-10" />
              </div>

              <div>
                <h4 className="text-xl font-extrabold text-slate-900">
                  Booking Successfully Confirmed!
                </h4>
                <p className="text-xs text-slate-500 mt-1">
                  Order ID:{' '}
                  <span className="font-mono font-bold text-orange-600">{confirmedOrderId}</span>
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-xs flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-bold">
                  <Award className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    +{lastEarnedPoints} DSD Points Credited
                    {lastRedeemedPoints > 0 ? ` (${lastRedeemedPoints} pts redeemed)` : ''}
                  </span>
                </div>
                <span className="font-mono font-extrabold text-emerald-700 tabular-nums">
                  Bal: {loyalty.pointsBalance} pts
                </span>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-left text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Patient:</span>
                  <span className="font-bold text-slate-900">
                    {patient.name} ({patient.age}Y)
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Location:</span>
                  <span className="font-bold text-slate-900 truncate max-w-[200px]">
                    {patient.address}, {patient.pincode}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Scheduled Slot:</span>
                  <span className="font-bold text-slate-900">
                    {patient.collectionDate} · {patient.collectionTimeSlot}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Payable Amount:</span>
                  <span className="font-bold text-orange-600 font-mono tabular-nums">
                    ₹{finalTotal.toLocaleString('en-IN')} (Pay on Collection)
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-orange-50 border border-orange-200 text-orange-950 text-xs text-left flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                <span>
                  Our Ramghat Road, Aligarh phlebotomy team is assigned and will arrive with sterile barcoded 2–8°C kits{hasECGInCart ? ' and our calibrated 12-lead ECG unit' : ''}.
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Footer CTA */}
        {cartItems.length > 0 && step !== 'confirmation' && (
          <div className="p-4 border-t border-slate-200 bg-slate-50 shrink-0">
            {step === 'cart' ? (
              <button
                type="button"
                onClick={() => setStep('patient')}
                className="w-full py-3.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-orange-600/20"
              >
                <span>Proceed to Aligarh Address</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="px-4 py-3 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-100"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleConfirmBooking}
                  disabled={!hipaaConsentChecked}
                  className={`flex-1 py-3.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                    hipaaConsentChecked
                      ? 'bg-orange-600 hover:bg-orange-700 text-white shadow-lg shadow-orange-600/20'
                      : 'bg-slate-300 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <span>Confirm Home Collection</span>
                  <Check className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {step === 'confirmation' && (
          <div className="p-4 border-t border-slate-200 bg-slate-50 shrink-0">
            <button
              type="button"
              onClick={() => {
                onClearCart();
                setRedeemPointsChecked(false);
                setHipaaConsentChecked(false);
                setStep('cart');
                onClose();
              }}
              className="w-full py-3.5 rounded-xl bg-slate-900 text-white font-bold text-xs hover:bg-slate-800"
            >
              Done &amp; Return to Homepage
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
