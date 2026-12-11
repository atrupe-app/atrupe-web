// React

// UI
import { Button } from '@/components/ui/button'

// Components
import { IconComponent } from '@/components/common/Icon'
import { FormInput } from '@/components/common/form/FormInput'
import { PasswordValidation } from '@/components/common/form/PasswordValidation'
import { AUTH_BUTTON, AUTH_FIELD } from '@/components/auth/estilos'

// Third-party
import { useFormContext } from 'react-hook-form'

// Types
import { type NewPasswordType } from './schema'

// Icons
import {
  IconArrowNarrowRight,
  IconCircleCheckFilled,
} from '@tabler/icons-react'

// Lib
import { cn } from '@/lib/utils'

interface Props {
  onSubmit: (data: NewPasswordType) => void
}

export function NewPasswordForm({ onSubmit }: Props) {
  const form = useFormContext<NewPasswordType>()

  const {
    watch,
    handleSubmit,
    formState: { isSubmitting },
  } = form

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-6"
      noValidate
    >
      <div className="flex flex-wrap gap-5 w-full">
        <div className="flex-[1_0_200px] space-y-2">
          <FormInput
            name="password"
            label="Senha"
            type="password"
            className={AUTH_FIELD}
            autoFocus
          />
          <PasswordValidation password={watch('password')} />
        </div>
        <div className="flex-[1_0_200px] space-y-2">
          <FormInput
            name="confirmPassword"
            label="Repita a senha"
            type="password"
            className={AUTH_FIELD}
          />
          <div className="flex items-center gap-1 text-gray text-sm">
            <IconComponent
              size="sm"
              icon={IconCircleCheckFilled}
              className={cn(
                'ml-0.5',
                watch('password') === watch('confirmPassword') &&
                  watch('password') !== ''
                  ? 'text-success'
                  : 'text-gray-400',
              )}
            />
            Senha confirmada
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2.5">
        <Button
          type="submit"
          className={AUTH_BUTTON}
          RightIcon={IconArrowNarrowRight}
          isLoading={isSubmitting}
          disabled={isSubmitting || !form.formState.isValid}
        >
          Finalizar
        </Button>
      </div>
    </form>
  )
}
