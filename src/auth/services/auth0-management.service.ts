import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ManagementClient } from 'auth0';

@Injectable()
export class Auth0ManagementService {
  private managementClient: ManagementClient;
  private readonly logger = new Logger(Auth0ManagementService.name);

  constructor(private config: ConfigService) {
    this.managementClient = new ManagementClient({
      domain: this.config.get<string>('AUTH0_DOMAIN')!,
      clientId: this.config.get<string>('AUTH0_MGMT_CLIENT_ID')!,
      clientSecret: this.config.get<string>('AUTH0_MGMT_CLIENT_SECRET')!,
    });
  }

  async createUser(data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
  }) {
    try {
      const response = await this.managementClient.users.create({
        email: data.email,
        password: data.password,
        given_name: data.firstName,
        family_name: data.lastName,
        name: `${data.firstName} ${data.lastName}`,
        connection: 'Username-Password-Authentication',
        email_verified: false,
      });

      this.logger.log(`Auth0 user created: ${response.data.email}`);
      return response.data;
    } catch (error: any) {
      this.logger.error(`Failed to create Auth0 user: ${error.message}`);
      throw error;
    }
  }

  async updateUser(
    auth0Id: string,
    data: {
      firstName?: string;
      lastName?: string;
      email?: string;
      blocked?: boolean;
    },
  ) {
    try {
      const updateData: any = {};
      if (data.firstName) updateData.given_name = data.firstName;
      if (data.lastName) updateData.family_name = data.lastName;
      if (data.firstName && data.lastName) {
        updateData.name = `${data.firstName} ${data.lastName}`;
      }
      if (data.email) updateData.email = data.email;
      if (data.blocked !== undefined) updateData.blocked = data.blocked;

      const response = await this.managementClient.users.update(
        auth0Id,
        updateData,
      );

      this.logger.log(`Auth0 user updated: ${auth0Id}`);
      return response.data;
    } catch (error: any) {
      this.logger.error(`Failed to update Auth0 user: ${error.message}`);
      throw error;
    }
  }

  async deleteUser(auth0Id: string) {
    try {
      await this.managementClient.users.delete(auth0Id);
      this.logger.log(`Auth0 user deleted: ${auth0Id}`);
    } catch (error: any) {
      this.logger.error(`Failed to delete Auth0 user: ${error.message}`);
      throw error;
    }
  }

  async getUser(auth0Id: string) {
    try {
      const response = await this.managementClient.users.get(auth0Id);
      return response.data;
    } catch (error: any) {
      this.logger.error(`Failed to get Auth0 user: ${error.message}`);
      throw error;
    }
  }

  async assignRoles(auth0Id: string, roleIds: string[]) {
    try {
      await this.managementClient.users.roles.assign(auth0Id, {
        roles: roleIds,
      });
      this.logger.log(`Roles assigned to user: ${auth0Id}`);
    } catch (error: any) {
      this.logger.error(`Failed to assign roles: ${error.message}`);
      throw error;
    }
  }
}
