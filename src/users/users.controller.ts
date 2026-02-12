import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Logger,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import { AuthenticatedGuard } from 'src/auth/guards/authenticated.guard';
import { OptionalAuthGuard } from 'src/auth/guards/optional-auth.guard';
import type { Auth0User } from 'src/auth/interfaces/auth0-user.interface';
import { Auth0ManagementService } from 'src/auth/services/auth0-management.service';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';

@Controller('users')
export class UsersController {
  private readonly logger = new Logger(UsersController.name);
  constructor(
    private usersService: UsersService,
    private auth0ManagementService: Auth0ManagementService,
  ) {}

  @Post()
  @UseGuards(AuthenticatedGuard, RolesGuard)
  @Roles('admin')
  async create(@Body() createUserDto: CreateUserDto) {
    this.logger.log(`Creating user with email: ${createUserDto.email}`);

    let auth0User: any;
    try {
      auth0User = await this.auth0ManagementService.createUser({
        email: createUserDto.email,
        password: createUserDto.password, // Password goes to Auth0 ONLY
        firstName: createUserDto.firstName,
        lastName: createUserDto.lastName,
      });
    } catch (error: any) {
      this.logger.error(`Auth0 user creation failed: ${error.message}`);
      throw new BadRequestException(
        `Failed to create Auth0 account: ${error.message}`,
      );
    }
    try {
      const user = await this.usersService.create(
        auth0User.user_id, // Auth0 returns the user_id (sub)
        createUserDto, // Contains email, name, role (password excluded by service)
      );
      this.logger.log(`User created successfully: ${user.email}`);
      return {
        message: 'User created successfully',
        user,
      };
    } catch (error: any) {
      // ROLLBACK: If MongoDB save fails, delete the Auth0 user
      this.logger.error(`MongoDB save failed, rolling back Auth0 user`);
      try {
        await this.auth0ManagementService.deleteUser(auth0User.user_id);
      } catch (rollbackError: any) {
        this.logger.error(`Rollback failed: ${rollbackError.message}`);
      }
      throw new BadRequestException(`Failed to save user: ${error.message}`);
    }
  }

  @Get()
  @UseGuards(AuthenticatedGuard, RolesGuard)
  @Roles('admin')
  async findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
  ) {
    return this.usersService.findAll(
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 10,
      search,
    );
  }

  @Get('me')
  @UseGuards(AuthenticatedGuard)
  async getProfile(@CurrentUser() user: Auth0User) {
    const dbUser = await this.usersService.findByAuth0Id(user.profile.id);

    if (!dbUser) {
      throw new BadRequestException('User not found in database');
    }

    return {
      user: dbUser,
    };
  }

  @Patch(':id')
  @UseGuards(AuthenticatedGuard, RolesGuard)
  @Roles('admin')
  async update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    // Update in MongoDB
    const updatedUser = await this.usersService.update(id, updateUserDto);
    // Sync name/email changes to Auth0 if needed
    if (
      updatedUser.auth0Id &&
      (updateUserDto.firstName || updateUserDto.lastName)
    ) {
      try {
        await this.auth0ManagementService.updateUser(updatedUser.auth0Id, {
          firstName: updateUserDto.firstName,
          lastName: updateUserDto.lastName,
        });
      } catch (error: any) {
        this.logger.warn(`Failed to sync to Auth0: ${error.message}`);
        // Don't throw - MongoDB update succeeded
      }
    }
    return {
      message: 'User updated successfully',
      user: updatedUser,
    };
  }

  @Delete(':id')
  @UseGuards(AuthenticatedGuard, RolesGuard)
  @Roles('admin')
  async remove(@Param('id') id: string) {
    // Get user first to get auth0Id
    const user = await this.usersService.findById(id);
    // Soft delete in MongoDB
    await this.usersService.softDelete(id);
    // Block user in Auth0 (so they can't login)
    if (user.auth0Id) {
      try {
        await this.auth0ManagementService.updateUser(user.auth0Id, {
          blocked: true,
        });
      } catch (error: any) {
        this.logger.warn(`Failed to block Auth0 user: ${error.message}`);
      }
    }
    return {
      message: 'User deleted successfully',
    };
  }

  // Public endpoint - anyone can access
  @Get('public')
  getPublicData() {
    return {
      message: 'This is public data',
      timestamp: new Date().toISOString(),
    };
  }

  // Optional auth endpoint - works for both authenticated and guest users
  @Get('greeting')
  @UseGuards(OptionalAuthGuard)
  getGreeting(@CurrentUser() user?: Auth0User) {
    if (user) {
      return {
        message: `Hello, ${user.profile.displayName || 'User'}!`,
        authenticated: true,
      };
    }
    return {
      message: 'Hello, Guest!',
      authenticated: false,
    };
  }

  // Protected endpoint - get user's dashboard data
  @Get('dashboard')
  @UseGuards(AuthenticatedGuard)
  getDashboard(@CurrentUser() user: Auth0User) {
    return {
      user: {
        name: user.profile.displayName,
        email: user.profile.emails?.[0]?.value,
      },
      stats: {
        loginCount: 1,
        lastLogin: new Date().toISOString(),
      },
      message: 'Welcome to your dashboard!',
    };
  }
}
