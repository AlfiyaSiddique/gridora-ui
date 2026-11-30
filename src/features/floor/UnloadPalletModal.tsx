import { Button, Group, Modal, Text } from '@mantine/core';
import { notifications } from '@mantine/notifications';

import { IconTruckReturn } from '../../components/icons';
import { isApiError } from '../../api/client';
import { useUnloadPallet } from '../../api/hooks';
import type { Pallet } from '../../api/types';

/**
 * Confirmation step for Unload. It targets the pallet *id* captured when the
 * dialog opened: if another session unloads it first, the API answers 409
 * and the user is told exactly what happened instead of unloading the wrong pallet.
 */
export function UnloadPalletModal({ pallet, onClose }: { pallet: Pallet | null; onClose: () => void }) {
  const unload = useUnloadPallet();

  const confirm = async () => {
    if (!pallet) return;
    try {
      await unload.mutateAsync(pallet.id);
      notifications.show({
        color: 'green',
        title: 'Pallet unloaded',
        message: `${pallet.pallet_number} was returned from ${pallet.location} to A1 and left warehouse stock.`,
      });
    } catch (error) {
      notifications.show({
        color: 'red',
        title: 'Unload failed',
        message: isApiError(error) ? error.message : 'The pallet could not be unloaded.',
        autoClose: 8000,
      });
    } finally {
      onClose();
    }
  };

  return (
    <Modal opened={pallet !== null} onClose={onClose} title={<Text fw={600}>Unload pallet</Text>}>
      {pallet && (
        <>
          <Text size="sm">
            The shuttle will return pallet{' '}
            <Text span ff="monospace" fw={600}>
              {pallet.pallet_number}
            </Text>{' '}
            ({pallet.product_name}, qty {pallet.quantity}) from{' '}
            <Text span ff="monospace" fw={600}>
              {pallet.location}
            </Text>{' '}
            to A1, and it will leave warehouse stock.
          </Text>
          <Text size="sm" c="dimmed" mt="xs">
            The location becomes free immediately. The movement stays in the audit history.
          </Text>
          <Group justify="flex-end" mt="lg">
            <Button variant="default" onClick={onClose} disabled={unload.isPending}>
              Cancel
            </Button>
            <Button color="red" leftSection={<IconTruckReturn size={18} />} onClick={confirm} loading={unload.isPending}>
              Unload to A1
            </Button>
          </Group>
        </>
      )}
    </Modal>
  );
}
