import { Alert, Button, Group, Modal, NumberInput, Select, SimpleGrid, Stack, Text, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { useEffect, useState } from 'react';

import { IconAlertCircle, IconRoute, IconTruckLoading } from '../../components/icons';
import { isApiError } from '../../api/client';
import { useLoadPallet } from '../../api/hooks';
import type { Location, Pallet } from '../../api/types';
import { freeLocationsByDistance } from './floorUtils';

// Same rules as the API's LoadPalletSerializer; the server stays authoritative.
const PALLET_NUMBER_RE = /^[A-Z0-9][A-Z0-9-]{2,19}$/;
const BARCODE_RE = /^[A-Z0-9]{6,32}$/;

interface LoadFormValues {
  pallet_number: string;
  barcode: string;
  product_name: string;
  quantity: number | string;
  location: string | null;
}

const EMPTY: LoadFormValues = { pallet_number: '', barcode: '', product_name: '', quantity: '', location: null };

interface LoadPalletModalProps {
  opened: boolean;
  onClose: () => void;
  locations: Location[];
  presetLocation: string | null;
  onLoaded: (pallet: Pallet) => void;
}

export function LoadPalletModal({ opened, onClose, locations, presetLocation, onLoaded }: LoadPalletModalProps) {
  const load = useLoadPallet();
  const [serverError, setServerError] = useState<string | null>(null);
  const free = freeLocationsByDistance(locations);
  const nearest = free[0]?.code ?? null;

  const form = useForm<LoadFormValues>({
    initialValues: EMPTY,
    validate: {
      pallet_number: (v) =>
        PALLET_NUMBER_RE.test(v.trim().toUpperCase()) ? null : 'Use 3–20 letters, digits or hyphens, e.g. PLT-1042',
      barcode: (v) => (BARCODE_RE.test(v.trim().toUpperCase()) ? null : 'Use 6–32 letters or digits, no spaces'),
      product_name: (v) => (v.trim().length >= 2 && v.trim().length <= 120 ? null : 'Enter 2–120 characters'),
      quantity: (v) =>
        typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 100_000 ? null : 'Enter a whole number from 1 to 100,000',
      location: (v) => (v ? null : 'Choose a destination'),
    },
  });

  // Fresh form each time the dialog opens, pre-selecting the requested or nearest free location.
  useEffect(() => {
    if (!opened) return;
    form.setValues({ ...EMPTY, location: presetLocation ?? nearest });
    form.resetDirty();
    form.clearErrors();
    setServerError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opened]);

  const selected = form.values.location;
  const selectedTaken = Boolean(selected && !free.some((location) => location.code === selected));

  const handleSubmit = form.onSubmit(async (values) => {
    setServerError(null);
    try {
      const pallet = await load.mutateAsync({
        pallet_number: values.pallet_number.trim().toUpperCase(),
        barcode: values.barcode.trim().toUpperCase(),
        product_name: values.product_name.trim(),
        quantity: Number(values.quantity),
        location: values.location!,
      });
      notifications.show({
        color: 'green',
        title: 'Pallet stored',
        message: `${pallet.pallet_number} was palletised at A1 and moved to ${pallet.location}.`,
      });
      onLoaded(pallet);
      onClose();
    } catch (error) {
      if (isApiError(error)) {
        setServerError(error.message);
        form.setErrors(Object.fromEntries(Object.entries(error.fieldErrors).map(([field, messages]) => [field, messages[0]])));
      } else {
        setServerError('The pallet could not be loaded. Please try again.');
      }
    }
  });

  const options = free.map((location) => ({
    value: location.code,
    label: location.code === nearest ? `${location.code} — nearest to A1` : location.code,
  }));
  // Keep a just-taken selection visible so the warning below makes sense.
  if (selected && selectedTaken) options.unshift({ value: selected, label: `${selected} — now occupied` });

  return (
    <Modal opened={opened} onClose={onClose} title={<Text fw={600}>Load pallet</Text>} size="lg">
      <form onSubmit={handleSubmit} noValidate aria-label="Load pallet">
        <Stack gap="md">
          <Text size="sm" c="dimmed">
            The pallet is palletised at transfer point A1, then the shuttle moves it to the destination.
          </Text>

          {serverError && (
            <Alert color="red" variant="light" icon={<IconAlertCircle size={18} />} role="alert" data-testid="load-error">
              {serverError}
            </Alert>
          )}
          {free.length === 0 && (
            <Alert color="yellow" variant="light">
              Every storage location is occupied. Unload a pallet before loading another.
            </Alert>
          )}

          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
            <TextInput
              label="Pallet number"
              placeholder="PLT-1042"
              withAsterisk
              styles={{ input: { textTransform: 'uppercase', fontFamily: 'var(--mantine-font-family-monospace)' } }}
              {...form.getInputProps('pallet_number')}
            />
            <TextInput
              label="Barcode"
              placeholder="8901234567890"
              withAsterisk
              styles={{ input: { textTransform: 'uppercase', fontFamily: 'var(--mantine-font-family-monospace)' } }}
              {...form.getInputProps('barcode')}
            />
          </SimpleGrid>
          <TextInput label="Item / product name" placeholder="Hydraulic pump HX-200" withAsterisk {...form.getInputProps('product_name')} />
          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
            <NumberInput
              label="Quantity"
              placeholder="48"
              withAsterisk
              min={1}
              max={100_000}
              allowDecimal={false}
              allowNegative={false}
              clampBehavior="none"
              thousandSeparator=","
              {...form.getInputProps('quantity')}
            />
            <Select
              label="Destination"
              placeholder="Choose a free location"
              withAsterisk
              data={options}
              searchable
              // Re-picking the current destination must not clear it (Mantine's default toggles it off).
              allowDeselect={false}
              nothingFoundMessage="No free location matches"
              leftSection={<IconRoute size={16} />}
              description="Sorted by shuttle distance from A1"
              comboboxProps={{ withinPortal: true }}
              {...form.getInputProps('location')}
            />
          </SimpleGrid>
          {selectedTaken && (
            <Alert color="orange" variant="light" icon={<IconAlertCircle size={18} />}>
              {selected} was just filled by another session. Choose a different destination.
            </Alert>
          )}

          <Group justify="flex-end" mt="xs">
            <Button variant="default" onClick={onClose} disabled={load.isPending}>
              Cancel
            </Button>
            <Button
              type="submit"
              leftSection={<IconTruckLoading size={18} />}
              loading={load.isPending}
              disabled={free.length === 0}
            >
              Load pallet
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
