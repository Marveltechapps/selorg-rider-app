import React, {useEffect, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {ObStepLayout} from './ObStepLayout';
import {AppText} from '../../components/common/AppText';
import {LabeledInput} from '../../components/inputs/LabeledInput';
import {PrimaryButton} from '../../components/buttons/PrimaryButton';
import {useAppNavigation} from '../../hooks/useAppNavigation';
import {useRider} from '../../store/RiderContext';
import {profileApi} from '../../services/api';
import {
  bankDetailsError,
  maskBankAccount,
  normalizeIfsc,
  sanitizeBankAccount,
} from '../../utils/validation';
import {colors} from '../../theme';

/**
 * Onboarding step 6 — bank payout details.
 * Full account numbers stay in local component state only (never drafted to storage).
 * After a successful API save we keep masked review fields in RiderState.
 */
export function ObBankScreen() {
  const nav = useAppNavigation();
  const {state, actions} = useRider();
  const [holder, setHolder] = useState(state.obBankHolder || state.obName || '');
  const [account, setAccount] = useState('');
  const [confirm, setConfirm] = useState('');
  const [ifsc, setIfsc] = useState(state.obBankIfsc || '');
  const [bankName, setBankName] = useState(state.obBankName || '');
  const [branchName, setBranchName] = useState(state.obBankBranch || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [checkingExisting, setCheckingExisting] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      if (state.obBankSaved && state.obBankAccountMasked) {
        if (!cancelled) {
          setCheckingExisting(false);
        }
        return;
      }
      const result = await profileApi.listBankAccounts();
      if (cancelled) {
        return;
      }
      if (result.ok && Array.isArray(result.data) && result.data.length > 0) {
        const primary =
          result.data.find(a => a.isPrimary) || result.data[0];
        actions.patch({
          obBankHolder: primary.accountHolderName || state.obName || '',
          obBankIfsc: primary.ifscCode || '',
          obBankName: primary.bankName || '',
          obBankBranch: primary.branchName || '',
          obBankAccountMasked:
            primary.accountNumberMasked || primary.label || '****',
          obBankSaved: true,
        });
        setHolder(primary.accountHolderName || state.obName || '');
        setIfsc(primary.ifscCode || '');
        setBankName(primary.bankName || '');
        setBranchName(primary.branchName || '');
      }
      setCheckingExisting(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [actions, state.obBankAccountMasked, state.obBankSaved, state.obName]);

  const validationError = bankDetailsError({
    accountHolderName: holder,
    accountNumber: account,
    confirmAccountNumber: confirm,
    ifscCode: ifsc,
    bankName,
    requireBankName: false,
  });

  const alreadySaved = state.obBankSaved && !!state.obBankAccountMasked;
  const canContinue =
    alreadySaved || (!validationError && account.length > 0 && !checkingExisting);

  const onContinue = async () => {
    if (saving) {
      return;
    }

    // Rider already has an account on the server (or saved this session).
    if (alreadySaved && (!account || account.length === 0)) {
      nav.navigate('ObReview');
      return;
    }

    const err = bankDetailsError({
      accountHolderName: holder,
      accountNumber: account,
      confirmAccountNumber: confirm,
      ifscCode: ifsc,
      bankName,
      requireBankName: false,
    });
    if (err) {
      setError(err);
      return;
    }

    setSaving(true);
    setError('');
    const payload = {
      accountHolderName: holder.trim(),
      accountNumber: account.trim(),
      ifscCode: normalizeIfsc(ifsc),
      ...(bankName.trim() ? {bankName: bankName.trim()} : {}),
      ...(branchName.trim() ? {branchName: branchName.trim()} : {}),
    };
    const result = await profileApi.addBankAccount(payload);
    setSaving(false);
    if (!result.ok) {
      // Never echo account numbers from server/client into the error line.
      const message = (result.error || 'Could not save bank details').replace(
        /\d{6,}/g,
        '****',
      );
      setError(message);
      return;
    }

    actions.patch({
      obBankHolder: payload.accountHolderName,
      obBankIfsc: payload.ifscCode,
      obBankName: bankName.trim(),
      obBankBranch: branchName.trim(),
      obBankAccountMasked: maskBankAccount(payload.accountNumber),
      obBankSaved: true,
    });
    setAccount('');
    setConfirm('');
    nav.navigate('ObReview');
  };

  return (
    <ObStepLayout
      step={6}
      title="Bank details"
      subtitle="Payouts go to this account after approval"
      onBack={() => nav.goBack()}
      footer={
        <PrimaryButton
          label={
            saving
              ? 'Saving…'
              : alreadySaved && !account
                ? 'Review & Submit'
                : 'Save & continue'
          }
          onPress={() => {
            void onContinue();
          }}
          disabled={!canContinue || saving || checkingExisting}
        />
      }>
      <View style={styles.fields}>
        {checkingExisting ? (
          <AppText style={styles.hint}>Checking saved bank details…</AppText>
        ) : null}
        {alreadySaved && !account ? (
          <View style={styles.savedCard}>
            <AppText style={styles.savedTitle}>Bank account on file</AppText>
            <AppText style={styles.savedLine}>
              {state.obBankHolder || holder || '—'}
            </AppText>
            <AppText style={styles.savedLine}>
              {state.obBankAccountMasked} · {state.obBankIfsc || ifsc || '—'}
            </AppText>
            {(state.obBankName || bankName) ? (
              <AppText style={styles.savedLine}>
                {state.obBankName || bankName}
                {state.obBankBranch || branchName
                  ? ` · ${state.obBankBranch || branchName}`
                  : ''}
              </AppText>
            ) : null}
            <AppText style={styles.hint}>
              Continue to review, or enter new details below to replace.
            </AppText>
          </View>
        ) : null}
        {!!error && <AppText style={styles.error}>{error}</AppText>}
        <LabeledInput
          label="Account holder name"
          value={holder}
          onChangeText={setHolder}
          placeholder="Name as on the bank account"
          autoCapitalize="words"
        />
        <LabeledInput
          label="Bank account number"
          value={account}
          onChangeText={v => setAccount(sanitizeBankAccount(v))}
          placeholder="9–18 digit account number"
          keyboardType="number-pad"
        />
        <LabeledInput
          label="Confirm account number"
          value={confirm}
          onChangeText={v => setConfirm(sanitizeBankAccount(v))}
          placeholder="Re-enter account number"
          keyboardType="number-pad"
        />
        <LabeledInput
          label="IFSC code"
          value={ifsc}
          onChangeText={v => setIfsc(normalizeIfsc(v))}
          placeholder="e.g. HDFC0001234"
          autoCapitalize="characters"
        />
        <LabeledInput
          label="Bank name (optional)"
          value={bankName}
          onChangeText={setBankName}
          placeholder="e.g. HDFC Bank"
          autoCapitalize="words"
        />
        <LabeledInput
          label="Branch name (optional)"
          value={branchName}
          onChangeText={setBranchName}
          placeholder="e.g. Koramangala"
          autoCapitalize="words"
        />
      </View>
    </ObStepLayout>
  );
}

const styles = StyleSheet.create({
  fields: {gap: 18},
  error: {fontWeight: '600', fontSize: 13, color: colors.danger},
  hint: {
    fontWeight: '500',
    fontSize: 12,
    color: colors.textMuted,
    lineHeight: 17,
  },
  savedCard: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.fieldBg,
    borderRadius: 14,
    padding: 14,
    gap: 4,
  },
  savedTitle: {fontWeight: '700', fontSize: 13, color: colors.ink, marginBottom: 4},
  savedLine: {fontWeight: '600', fontSize: 13, color: colors.textSecondary},
});
