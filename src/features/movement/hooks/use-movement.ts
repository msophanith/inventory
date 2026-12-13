import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { gooeyToast } from 'goey-toast';

import { movementService } from '@/services';
import type {
  Movement,
  MovementFilter,
} from '@/services/movement';
import { useMovementStore } from '@/features/movement/store/use-movement-store';
import { useLanguage } from '@/i18n/language-context';

const useMovement = (filters?: MovementFilter) => {
  const { t } = useLanguage();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['movement', filters],
    queryFn: () => movementService.getAll(filters),
  });

  const open = useMovementStore((state) => state.isMovementModalOpen);
  const setOpen = useMovementStore((state) => state.setIsMovementModalOpen);
  
  const type = useMovementStore((state) => state.movementFormType);
  const setType = useMovementStore((state) => state.setMovementFormType);

  const useGetMovementById = (id: string) => {
    const { data, isLoading } = useQuery({
      queryKey: ['movement', id],
      queryFn: () => movementService.getMovementsByProductId(id),
      enabled: !!id,
    });

    return { data, isLoading };
  };

  const { mutateAsync: createMovement, isPending: isCreatingMovement } =
    useMutation({
      mutationFn: (product: Omit<Movement, 'createdAt'>) =>
        movementService.addMovement(product),
      onSuccess: () => {
        queryClient.invalidateQueries({
          queryKey: ['movement'],
        });
        queryClient.invalidateQueries({
          queryKey: ['product'],
        });
      },
    });

  const { mutateAsync: updateMovement, isPending: isUpdatingMovement } =
    useMutation({
      mutationFn: (product: Partial<Movement>) =>
        movementService.addMovement(product),
      onSuccess: () => {
        queryClient.invalidateQueries({
          queryKey: ['movement'],
        });
        queryClient.invalidateQueries({
          queryKey: ['product'],
        });
        const typeLabel =
          type === 'IN'
            ? t('movement.in')
            : type === 'OUT'
              ? t('movement.out')
              : t('movement.return');
        gooeyToast.success(t('movement.stockUpdated', { type: typeLabel }));
      },
      onError: (error) => {
        gooeyToast.error(error?.message || t('movement.updateFailed'));
      },
    });

  const { data: summary, isLoading: isGettingSummary } = useQuery({
    queryKey: ['today-sales'],
    queryFn: () => movementService.getTodaySale(),
  });

  return {
    data,
    isLoading,
    summary,
    isGettingSummary,
    useGetMovementById,
    createMovement,
    isCreatingMovement,
    open,
    type,
    setOpen,
    setType,
    updateMovement,
    isUpdatingMovement,
  };
};

export { useMovement };
