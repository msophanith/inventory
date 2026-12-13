import { useMemo } from 'react';
import * as yup from 'yup';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '@/features/auth/use-auth';
import { useLanguage } from '@/i18n/language-context';

import { isMobileDevice } from '@/utils/device';

export interface LoginFormValues {
  email: string;
  password: string;
}

const useLogin = () => {
  const { signIn } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const loginSchema = useMemo(
    () =>
      yup.object({
        email: yup
          .string()
          .email(t('auth.emailInvalid'))
          .required(t('auth.emailRequired')),
        password: yup
          .string()
          .min(6, t('auth.passwordMinLength'))
          .required(t('auth.passwordRequired')),
      }),
    [t],
  );

  const form = useForm<LoginFormValues>({
    resolver: yupResolver(loginSchema),
  });

  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const handleSubmit = form.handleSubmit(async ({ email, password }) => {
    setServerError(null);
    const { error } = await signIn(email, password);
    if (error) {
      setServerError(error);
    } else {
      const destination = isMobileDevice() ? '/scan' : '/';
      navigate(destination, { replace: true });
    }
  });

  return {
    form,
    errors: form.formState.errors,
    formState: form.formState,
    showPassword,
    setShowPassword,
    serverError,
    handleSubmit,
  };
};

export { useLogin };
