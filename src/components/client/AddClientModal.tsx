"use client";

import Modal from "@/components/ui/Modal";
import AddClientWorkspace from "./AddClientWorkspace";

interface AddClientModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AddClientModal({ isOpen, onClose }: AddClientModalProps) {
  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title="New Client"
      size="wide"
    >
      <AddClientWorkspace onSuccess={onClose} onCancel={onClose} />
    </Modal>
  );
}
